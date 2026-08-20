import mongoose from 'mongoose';

const searchHistorySchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  query: {
    type: String,
    required: true,
    trim: true
  },
  destination: {
    type: String,
    required: true
  },
  results: [{
    platform: {
      type: String,
      enum: ['Amazon', 'Walmart', 'Costco', 'Sam\'s Club']
    },
    productTitle: String,
    price: Number,
    currency: String,
    shipping: Number,
    total: Number,
    available: Boolean,
    link: String,
    deliveryDays: String,
    imageUrl: String
  }],
  bestDeal: {
    platform: String,
    total: Number,
    savings: Number
  },
  searchedAt: {
    type: Date,
    default: Date.now
  }
});

// 索引优化查询
searchHistorySchema.index({ userId: 1, searchedAt: -1 });

export default mongoose.model('SearchHistory', searchHistorySchema);
