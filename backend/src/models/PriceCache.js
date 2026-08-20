import mongoose from 'mongoose';

const priceCacheSchema = new mongoose.Schema({
  productKey: {
    type: String,
    required: true,
    unique: true
  },
  platform: {
    type: String,
    required: true
  },
  data: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  expiresAt: {
    type: Date,
    required: true,
    default: () => new Date(Date.now() + 60 * 60 * 1000) // 1小时后过期
  }
});

// TTL 索引，自动删除过期文档
priceCacheSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model('PriceCache', priceCacheSchema);
