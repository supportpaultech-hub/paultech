const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');
const cloudinary = require('../config/cloudinary');
const ResumeFile = require('../models/ResumeFile');

const MAX_MONGO_BUFFER_BYTES = 14 * 1024 * 1024; // Keep safely below MongoDB 16MB BSON document cap

const MIME_MAP = {
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.txt': 'text/plain'
};

/**
 * Determine clean lowercase extension and matching MIME type from a filename or URL.
 */
const getMimeAndExt = (filenameOrUrl = '') => {
  const cleanStr = (filenameOrUrl || '').split('?')[0].split('#')[0];
  const ext = path.extname(cleanStr).toLowerCase() || '.pdf';
  const contentType = MIME_MAP[ext] || 'application/octet-stream';
  return { ext, contentType };
};

/**
 * Upload resume file to Cloudinary using 'image' for image files and 'raw' for documents (PDF/DOC/DOCX).
 */
const uploadResumeToCloudinary = async (filePath) => {
  try {
    const ext = path.extname(filePath || '').toLowerCase();
    const isImage = ['.jpg', '.jpeg', '.png', '.webp'].includes(ext);
    const result = await cloudinary.uploader.upload(filePath, {
      folder: 'paultech_resumes',
      resource_type: isImage ? 'image' : 'raw',
      access_mode: 'public',
      type: 'upload'
    });
    return result.secure_url;
  } catch (err) {
    console.error('Cloudinary resume upload error:', err);
    return null;
  }
};

/**
 * Persist uploaded file buffer directly into MongoDB ResumeFile collection as permanent backup.
 */
const saveResumeBufferToMongo = async ({ file, buffer, filename, contentType, applicationId, studentId }) => {
  try {
    let dataBuffer = buffer;
    let resolvedFilename = filename;
    let resolvedMime = contentType;

    if (!dataBuffer && file && file.path && fs.existsSync(file.path)) {
      dataBuffer = fs.readFileSync(file.path);
      resolvedFilename = resolvedFilename || file.originalname || file.filename;
      resolvedMime = resolvedMime || file.mimetype || getMimeAndExt(resolvedFilename).contentType;
    }

    if (!dataBuffer || dataBuffer.length === 0 || dataBuffer.length > MAX_MONGO_BUFFER_BYTES) {
      return null;
    }

    const { contentType: fallbackMime } = getMimeAndExt(resolvedFilename);
    const finalMime = (resolvedMime && resolvedMime !== 'application/octet-stream') ? resolvedMime : fallbackMime;

    const query = applicationId ? { applicationId } : (studentId ? { studentId } : null);
    if (query) {
      const existing = await ResumeFile.findOne(query);
      if (existing) {
        existing.filename = resolvedFilename || existing.filename;
        existing.contentType = finalMime;
        existing.size = dataBuffer.length;
        existing.data = dataBuffer;
        return await existing.save();
      }
    }

    return await ResumeFile.create({
      applicationId: applicationId || undefined,
      studentId: studentId || undefined,
      filename: resolvedFilename || 'resume.pdf',
      contentType: finalMime,
      size: dataBuffer.length,
      data: dataBuffer
    });
  } catch (err) {
    console.error('Error saving resume buffer to MongoDB:', err.message);
    return null;
  }
};

/**
 * Fetch remote binary buffer via HTTP/HTTPS, rejecting JSON error payloads (e.g. Cloudinary 401/404).
 */
const fetchRemoteBuffer = (targetUrl, maxRedirects = 4) => {
  return new Promise((resolve) => {
    if (maxRedirects <= 0) {
      return resolve(null);
    }

    try {
      const client = targetUrl.startsWith('https:') ? https : http;
      const request = client.get(targetUrl, (remoteRes) => {
        if (remoteRes.statusCode >= 300 && remoteRes.statusCode < 400 && remoteRes.headers.location) {
          let redirectUrl = remoteRes.headers.location;
          if (!redirectUrl.startsWith('http')) {
            const parsed = new URL(targetUrl);
            redirectUrl = new URL(redirectUrl, parsed.origin).href;
          }
          remoteRes.resume();
          return fetchRemoteBuffer(redirectUrl, maxRedirects - 1).then(resolve);
        }

        if (remoteRes.statusCode !== 200) {
          remoteRes.resume();
          return resolve(null);
        }

        const contentType = (remoteRes.headers['content-type'] || '').toLowerCase();
        if (contentType.includes('application/json') || contentType.includes('text/html')) {
          remoteRes.resume();
          return resolve(null);
        }

        const chunks = [];
        remoteRes.on('data', (chunk) => chunks.push(chunk));
        remoteRes.on('end', () => {
          const buffer = Buffer.concat(chunks);
          if (buffer.length === 0) return resolve(null);
          resolve({ buffer, contentType: remoteRes.headers['content-type'] || '' });
        });
        remoteRes.on('error', () => resolve(null));
      });

      request.on('error', () => resolve(null));
      request.setTimeout(15000, () => {
        request.destroy();
        resolve(null);
      });
    } catch (err) {
      resolve(null);
    }
  });
};

/**
 * Resolve signed Cloudinary API download URL for our cloud account (works for both raw and PDF/image assets).
 */
const resolveCloudinaryDownloadUrl = (resumeUrl) => {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  if (!cloudName || !resumeUrl || !resumeUrl.includes(`/${cloudName}/`)) {
    return null;
  }

  const match = resumeUrl.match(/\/(image|raw)\/upload\/(?:v\d+\/)?(.+)$/);
  if (!match) return null;

  const resourceType = match[1];
  let publicId = decodeURIComponent(match[2]);
  let format = '';

  if (resourceType === 'image') {
    const extMatch = publicId.match(/\.([a-zA-Z0-9]+)$/);
    if (extMatch) {
      format = extMatch[1];
      publicId = publicId.slice(0, -extMatch[0].length);
    }
  }

  return cloudinary.utils.private_download_url(publicId, format, {
    resource_type: resourceType,
    type: 'upload',
    expires_at: Math.floor(Date.now() / 1000) + 3600
  });
};

const sendFileBuffer = (res, buffer, contentType, safeFilename) => {
  const isWordDoc = safeFilename.toLowerCase().endsWith('.doc') || safeFilename.toLowerCase().endsWith('.docx');
  const disposition = isWordDoc ? 'attachment' : 'inline';
  res.setHeader('Content-Type', contentType || 'application/pdf');
  res.setHeader('Content-Disposition', `${disposition}; filename="${safeFilename}"`);
  return res.send(buffer);
};

/**
 * Serve candidate/student resume from MongoDB -> Local Disk -> Signed Cloudinary Download -> External Fallback.
 */
const serveResumeStream = async ({ res, candidateName, resumeUrl, localResumePath, applicationId, studentId }) => {
  const safeName = (candidateName || 'Candidate').replace(/[^a-zA-Z0-9_-]/g, '_');
  const sourcePathForExt = localResumePath || resumeUrl || '';
  const { ext, contentType: inferredMime } = getMimeAndExt(sourcePathForExt);
  const safeFilename = `${safeName}_Resume${ext}`;

  // 1. Permanent MongoDB ResumeFile storage
  const mongoQuery = [];
  if (applicationId) mongoQuery.push({ applicationId });
  if (studentId) mongoQuery.push({ studentId });

  if (mongoQuery.length > 0) {
    const storedFile = await ResumeFile.findOne({ $or: mongoQuery });
    if (storedFile && storedFile.data) {
      const storedExt = path.extname(storedFile.filename || '').toLowerCase() || ext;
      const finalName = `${safeName}_Resume${storedExt}`;
      return sendFileBuffer(res, storedFile.data, storedFile.contentType || inferredMime, finalName);
    }
  }

  // 2. Local Disk storage (if still present before container restart)
  const localCandidates = [];
  if (localResumePath) {
    localCandidates.push(path.join(__dirname, '..', localResumePath));
  }
  if (resumeUrl && resumeUrl.startsWith('/uploads/')) {
    localCandidates.push(path.join(__dirname, '..', resumeUrl));
  }
  if (resumeUrl) {
    const basename = path.basename(resumeUrl.split('?')[0]);
    if (basename) {
      localCandidates.push(path.join(__dirname, '../uploads', basename));
    }
  }

  for (const localPath of localCandidates) {
    if (fs.existsSync(localPath)) {
      const diskBuffer = fs.readFileSync(localPath);
      await saveResumeBufferToMongo({
        buffer: diskBuffer,
        filename: safeFilename,
        contentType: inferredMime,
        applicationId,
        studentId
      });
      return sendFileBuffer(res, diskBuffer, inferredMime, safeFilename);
    }
  }

  // 3. Remote / Cloudinary retrieval (never redirects user browser to 401 JSON errors)
  if (resumeUrl && resumeUrl.startsWith('http')) {
    const candidateUrls = [];
    const signedUrl = resolveCloudinaryDownloadUrl(resumeUrl);
    if (signedUrl) candidateUrls.push(signedUrl);

    const cleanedUrl = resumeUrl.replace('/fl_attachment/', '/');
    candidateUrls.push(cleanedUrl);

    // Fallback for legacy external-cloud image/upload PDFs (e.g. old Cloudinary accounts)
    let isLegacyImageFallback = false;
    if (cleanedUrl.includes('/image/upload/') && cleanedUrl.toLowerCase().endsWith('.pdf')) {
      candidateUrls.push(cleanedUrl.replace(/\.pdf$/i, '.jpg'));
    }

    for (let i = 0; i < candidateUrls.length; i++) {
      const target = candidateUrls[i];
      const result = await fetchRemoteBuffer(target);
      if (result && result.buffer) {
        isLegacyImageFallback = target.toLowerCase().endsWith('.jpg') && !cleanedUrl.toLowerCase().endsWith('.jpg');
        const resolvedExt = isLegacyImageFallback ? '.jpg' : ext;
        const resolvedName = `${safeName}_Resume${resolvedExt}`;
        const resolvedMime = result.contentType || (isLegacyImageFallback ? 'image/jpeg' : inferredMime);

        // Auto-cache into MongoDB so future requests never hit Cloudinary ACL/network delays
        await saveResumeBufferToMongo({
          buffer: result.buffer,
          filename: resolvedName,
          contentType: resolvedMime,
          applicationId,
          studentId
        });

        return sendFileBuffer(res, result.buffer, resolvedMime, resolvedName);
      }
    }
  }

  return res.status(404).send(`
    <html>
      <head><title>Resume Unavailable</title></head>
      <body style="font-family: system-ui, sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; background: #EAEFF5; margin: 0;">
        <div style="background: #fff; padding: 32px; border-radius: 16px; border: 1px solid #e2e8f0; max-width: 460px; text-align: center; box-shadow: 0 4px 20px rgba(0,0,0,0.06);">
          <h2 style="color: #0f172a; margin-top: 0;">Resume File Unavailable</h2>
          <p style="color: #475569; font-size: 14px; line-height: 1.6;">
            The resume document could not be loaded from cloud or database storage. Please contact support or ask the candidate to re-upload.
          </p>
        </div>
      </body>
    </html>
  `);
};

module.exports = {
  getMimeAndExt,
  uploadResumeToCloudinary,
  saveResumeBufferToMongo,
  serveResumeStream
};
