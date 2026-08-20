import jwt from 'jsonwebtoken';

/**
 * JWT 认证中间件
 * 验证请求头中的 token，并将用户信息附加到 req.user
 */
export const protect = async (req, res, next) => {
  try {
    let token;

    // 从 Authorization header 获取 token
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: '未授权，请先登录'
      });
    }

    // 验证 token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 从内存中获取用户信息
    const user = global.memoryStore.users.find(u => u.id === decoded.id);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: '用户不存在'
      });
    }

    req.user = {
      _id: user.id,
      id: user.id,
      username: user.username,
      email: user.email
    };

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Token 无效或已过期'
    });
  }
};
