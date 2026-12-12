const Testimonial = require('../models/Testimonial');
const { getOrSetCache, invalidateCache } = require('../utils/ttlCache');

const getTestimonials = async (req, res) => {
  try {
    const testimonials = await getOrSetCache('testimonials:all', () => Testimonial.find().sort({ createdAt: -1 }).lean());
    res.json(testimonials);
  } catch (err) {
    console.error('Error fetching testimonials:', err);
    res.status(500).json({ error: 'Failed to fetch testimonials' });
  }
};

const createTestimonial = async (req, res) => {
  try {
    const { clientName, clientRole, review, rating } = req.body;
    
    if (!review || !rating) {
      return res.status(400).json({ error: 'Review text and rating are required' });
    }

    const newTestimonial = new Testimonial({
      clientName: (clientName || '').trim(),
      clientRole: (clientRole || '').trim(),
      review: (review || '').trim(),
      rating: Number(rating) || 5
    });

    await newTestimonial.save();
    invalidateCache('testimonials:all');
    res.status(201).json(newTestimonial);
  } catch (err) {
    console.error('Error creating testimonial:', err);
    res.status(500).json({ error: 'Failed to create testimonial' });
  }
};

const updateTestimonial = async (req, res) => {
  try {
    const { id } = req.params;
    const { clientName, clientRole, review, rating } = req.body;

    if (!review || !rating) {
      return res.status(400).json({ error: 'Review text and rating are required' });
    }

    const updated = await Testimonial.findByIdAndUpdate(
      id,
      {
        clientName: (clientName || '').trim(),
        clientRole: (clientRole || '').trim(),
        review: (review || '').trim(),
        rating: Number(rating) || 5
      },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ error: 'Testimonial not found' });
    }

    invalidateCache('testimonials:all');
    res.json(updated);
  } catch (err) {
    console.error('Error updating testimonial:', err);
    res.status(500).json({ error: 'Failed to update testimonial' });
  }
};

const deleteTestimonial = async (req, res) => {
  try {
    const { id } = req.params;
    await Testimonial.findByIdAndDelete(id);
    invalidateCache('testimonials:all');
    res.json({ message: 'Testimonial deleted successfully' });
  } catch (err) {
    console.error('Error deleting testimonial:', err);
    res.status(500).json({ error: 'Failed to delete testimonial' });
  }
};

module.exports = { getTestimonials, createTestimonial, updateTestimonial, deleteTestimonial };
