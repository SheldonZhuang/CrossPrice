import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

/**
 * 生成 JWT Token
 */
export const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d'
  });
};

/**
 * 查找用户
 */
const findUser = (query) => {
  return global.memoryStore.users.find(user => {
    if (query.email) return user.email === query.email;
    if (query.username) return user.username === query.username;
    if (query.id) return user.id === query.id;
    return false;
  });
};

/**
 * 用户注册
 */
export const register = async (username, email, password) => {
  // 检查用户是否已存在
  const existingUser = findUser({ email }) || findUser({ username });
  if (existingUser) {
    throw new Error('用户名或邮箱已被使用');
  }

  // 加密密码
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);

  // 创建新用户
  const user = {
    id: Date.now().toString(),
    username,
    email,
    password: hashedPassword,
    preferredLanguage: 'zh',
    preferredCurrency: 'USD',
    createdAt: new Date()
  };

  global.memoryStore.users.push(user);

  // 生成 token
  const token = generateToken(user.id);

  return {
    token,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      preferredLanguage: user.preferredLanguage,
      preferredCurrency: user.preferredCurrency
    }
  };
};

/**
 * 用户登录
 */
export const login = async (email, password) => {
  // 查找用户
  const user = findUser({ email });
  if (!user) {
    throw new Error('邮箱或密码错误');
  }

  // 验证密码
  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    throw new Error('邮箱或密码错误');
  }

  // 生成 token
  const token = generateToken(user.id);

  return {
    token,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      preferredLanguage: user.preferredLanguage,
      preferredCurrency: user.preferredCurrency
    }
  };
};

/**
 * 获取当前用户信息
 */
export const getCurrentUser = async (userId) => {
  const user = findUser({ id: userId });
  if (!user) {
    throw new Error('用户不存在');
  }

  return {
    id: user.id,
    username: user.username,
    email: user.email,
    preferredLanguage: user.preferredLanguage,
    preferredCurrency: user.preferredCurrency
  };
};

/**
 * 更新用户偏好设置
 */
export const updatePreferences = async (userId, preferences) => {
  const user = findUser({ id: userId });
  if (!user) {
    throw new Error('用户不存在');
  }

  // 更新偏好
  if (preferences.preferredLanguage) {
    user.preferredLanguage = preferences.preferredLanguage;
  }
  if (preferences.preferredCurrency) {
    user.preferredCurrency = preferences.preferredCurrency;
  }

  return {
    id: user.id,
    username: user.username,
    email: user.email,
    preferredLanguage: user.preferredLanguage,
    preferredCurrency: user.preferredCurrency
  };
};
