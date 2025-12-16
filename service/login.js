const { UserDao } = require('@service/user');
const { generateToken } = require('@lib/jwt');
const { Auth } = require('@middlewares/auth');
const auth = new Auth();

class LoginManager {
  // 用户登录
  static async userLogin({ email, password }) {
    // 验证账号密码是否正确
    const user = await UserDao.verify(email, password);
    return generateToken(user.id, auth.SUPER_ADMIN);
  };
};

module.exports = {
  LoginManager
}
