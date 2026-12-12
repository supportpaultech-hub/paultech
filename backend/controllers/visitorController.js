const Visitor = require('../models/Visitor');

const BASE_VISITOR_COUNT = 147800;

// Get and increment visitor count atomically in a single DB round-trip
exports.incrementVisitorCount = async (req, res) => {
  try {
    let visitor = await Visitor.findOneAndUpdate(
      {},
      { $inc: { count: 1 }, $set: { updatedAt: new Date() } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    ).lean();

    if (!visitor.count || visitor.count < BASE_VISITOR_COUNT) {
      visitor = await Visitor.findOneAndUpdate(
        {},
        { $set: { count: BASE_VISITOR_COUNT, updatedAt: new Date() } },
        { new: true }
      ).lean();
    }

    res.json({ count: visitor.count });
  } catch (err) {
    console.error('Error in visitor count:', err);
    res.status(500).json({ error: 'Server error' });
  }
};
