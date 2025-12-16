const { Rule, LinValidator } = require("@core/validator/lin-validator");

const { UserDao } = require("@service/user");

const userDao = new UserDao();

class RegisterValidator extends LinValidator {
  constructor() {
    super();
    this.email = new Rule("isEmail", "电子邮箱不符合规范，请输入正确的邮箱");
    this.password1 = new Rule("matches","密码长度必须在8~16位之间，包含，字母、数字、特殊字符。", /^(?=.*[A-Za-z])(?=.*\d)(?=.*[$@$!%*#?&])[A-Za-z\d$@$!%*#?&]{8,16}$/);
    this.password2 = this.password1;
    this.username = new Rule("isLength", "昵称长度必须在2~16之间", { min: 2, max: 16, });
  }
  validatePassword(req) {
    if (req.body.password1 !== req.body.password2) {
      return [false, "两次输入的密码不一致，请重新输入"];
    }
    return true;
  }

  async checkUserByEmail(email) {
    if (await userDao.isExist([email],'email')) {
       throw new global.errs.Existing("邮箱已被注册，请重新输入邮箱");
    }
  }
  
}

class UserLoginValidator extends LinValidator {
  constructor() {
    super();
    this.email = new Rule("isEmail", "电子邮箱不符合规范，请输入正确的邮箱");
    // 用户密码指定范围
    this.password =  new Rule( "matches", "密码长度必须在8~16位之间，包含，字母、数字、特殊字符。",
        /^(?=.*[A-Za-z])(?=.*\d)(?=.*[$@$!%*#?&])[A-Za-z\d$@$!%*#?&]{8,16}$/
      );
  }
}

class TokenNotEmptyValidator extends LinValidator {
  constructor() {
    super();
    this.token = new Rule("isLength", "不允许为空", { min: 1 });
  }
}

class PositiveIdParamsValidator extends LinValidator {
  constructor() {
    super();
    this.id = new Rule('isInt', '用户ID需要正整数', { min: 1 });
  }
}


module.exports = {
  RegisterValidator,
  UserLoginValidator,
  TokenNotEmptyValidator,
  PositiveIdParamsValidator
};
