const { Rule, LinValidator } = require("@core/validator/lin-validator");

class RegisterValidator extends LinValidator {
  constructor() {
    super();
    this.email = new Rule("isEmail", "电子邮箱不符合规范，请输入正确的邮箱");
    this.password = new Rule(
      "matches",
      "密码长度必须在8~16位之间，包含，字母、数字、特殊字符。", /^(?=.*[A-Za-z])(?=.*\d)(?=.*[$@$!%*#?&])[A-Za-z\d$@$!%*#?&]{8,16}$/
    );
    this.confirmPassword = this.password;
    this.username = new Rule("isLength", "昵称长度必须在2~16之间", { min: 2, max: 16 });
    this.status = [
      new Rule("isOptional"),
      new Rule("isInt", "状态只能是0或1", { min: 0, max: 1 }),
    ];
  }

  validatePassword(req) {
    // 纯字符串/格式校验用 req.body.xxx；isInt/isFloat/isBoolean/isOptional 用 this.get("body.xxx") 拿解析后的值。
    if (req.body.password !== req.body.confirmPassword) {
      return [false, "两次输入的密码不一致，请重新输入", "confirmPassword"];
    }
    return true;
  }
}

class UserLoginValidator extends LinValidator {
  constructor() {
    super();
    this.email = new Rule("isEmail", "电子邮箱不符合规范，请输入正确的邮箱");
    this.password = new Rule(
      "matches",
      "密码长度必须在8~16位之间，包含，字母、数字、特殊字符。", /^(?=.*[A-Za-z])(?=.*\d)(?=.*[$@$!%*#?&])[A-Za-z\d$@$!%*#?&]{8,16}$/
    );
  }
}

class UserListValidator extends LinValidator {
  constructor() {
    super();
    this.page = [
      new Rule("isOptional", "", 1),
      new Rule("isInt", "page必须是正整数", { min: 1 }),
    ];
    this.page_size = [
      new Rule("isOptional", "", 10),
      new Rule("isInt", "page_size必须是正整数", { min: 1, max: 100 }),
    ];
    this.username = new Rule("isOptional");
    this.email = new Rule("isOptional");
    this.status = new Rule("isOptional");
  }
}

class UserUpdateValidator extends LinValidator {
  constructor() {
    super();
    this.id = new Rule("isInt", "用户ID需要正整数", { min: 1 });
    this.username = [
      new Rule("isOptional"),
      new Rule("isLength", "昵称长度必须在2~16之间", { min: 2, max: 16 }),
    ];
    this.email = [
      new Rule("isOptional"),
      new Rule("isEmail", "电子邮箱不符合规范"),
    ];
    this.status = [
      new Rule("isOptional"),
      new Rule("isInt", "状态只能是0或1", { min: 0, max: 1 }),
    ];
  }
}

// 修改密码
class UpdatePasswordValidator extends LinValidator {
  constructor() {
    super();
    this.oldPassword = new Rule("isLength", "旧密码不能为空", { min: 1 });
    this.newPassword = new Rule(
      "matches",
      "新密码8~16位，含字母、数字、特殊字符",
      /^(?=.*[A-Za-z])(?=.*\d)(?=.*[$@$!%*#?&])[A-Za-z\d$@$!%*#?&]{8,16}$/
    );
  }
}

class ForgotPasswordValidator extends LinValidator {
  constructor() {
    super();
    this.email = new Rule("isEmail", "电子邮箱不符合规范，请输入正确的邮箱");
  }
}

class ResetPasswordValidator extends LinValidator {
  constructor() {
    super();
    this.email = new Rule("isEmail", "电子邮箱不符合规范，请输入正确的邮箱");
    this.code = new Rule("matches", "验证码是 6 位数字", /^\d{6}$/);
    this.newPassword = new Rule(
      "matches",
      "新密码8~16位，含字母、数字、特殊字符",
      /^(?=.*[A-Za-z])(?=.*\d)(?=.*[$@$!%*#?&])[A-Za-z\d$@$!%*#?&]{8,16}$/
    );
  }
}

class UpdateProfileValidator extends LinValidator {
  constructor() {
    super();
    this.username = [
      new Rule("isOptional"),
      new Rule("isLength", "昵称长度必须在2~16之间", { min: 2, max: 16 }),
    ];
    this.email = [
      new Rule("isOptional"),
      new Rule("isEmail", "电子邮箱不符合规范"),
    ];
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
    this.id = new Rule("isInt", "用户ID需要正整数", { min: 1 });
  }
}

module.exports = {
  RegisterValidator,
  UserLoginValidator,
  UserListValidator,
  UserUpdateValidator,
  UpdatePasswordValidator,
  UpdateProfileValidator,
  ForgotPasswordValidator,
  ResetPasswordValidator,
  TokenNotEmptyValidator,
  PositiveIdParamsValidator,
};