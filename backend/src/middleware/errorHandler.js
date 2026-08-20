/**
 * 全局错误处理中间件
 */
export const errorHandler = (err, req, res, next) => {
  console.error('❌ 错误:', err);

  // Mongoose 验证错误
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map(e => e.message);
    return res.status(400).json({
      success: false,
      message: messages.join(', ')
    });
  }

  // Mongoose 重复键错误
  if (err.code === 11000) {
    return res.status(400).json({
      success: false,
      message: '该数据已存在'
    });
  }

  // JWT 错误
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      message: 'Token 无效'
    });
  }

  // 默认错误
  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || '服务器内部错误'
  });
};

/**
 * 404 错误处理
 */
export const notFound = (req, res) => {
  res.status(404).json({
    success: false,
    message: `路由不存在: ${req.originalUrl}`
  });
};
