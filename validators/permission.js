const { Rule, LinValidator } = require("@core/validator/lin-validator");

class CreatePermissionValidator extends LinValidator {
  constructor() {
    super();
    this.name = new Rule("isLength", "权限名称长度2~50", { min: 2, max: 50 });
    this.code = new Rule("isLength", "权限代码长度2~100", { min: 2, max: 100, optional: true });
    this.description = new Rule("isOptional", "", { optional: true });
    this.module = new Rule("isOptional", "", { optional: true });
    this.isCategory = new Rule("isBoolean", "isCategory必须是布尔值", { optional: true });
    this.p_id = new Rule("isInt", "父权限ID需要正整数", { min: 1, optional: true });
  }
}

class UpdatePermissionValidator extends LinValidator {
  constructor() {
    super();
    this.id = new Rule("isInt", "权限ID需要正整数", { min: 1 });
    this.name = new Rule("isLength", "权限名称长度2~50", { min: 2, max: 50, optional: true });
    this.code = new Rule("isLength", "权限代码长度2~100", { min: 2, max: 100, optional: true });
    this.description = new Rule("isOptional", "", { optional: true });
    this.module = new Rule("isOptional", "", { optional: true });
    this.p_id = new Rule("isInt", "父权限ID需要正整数", { min: 1, optional: true });
  }
}

class PositiveIdParamsValidator extends LinValidator {
  constructor() {
    super();
    this.id = new Rule("isInt", "权限ID需要正整数", { min: 1 });
  }
}

module.exports = {
  CreatePermissionValidator,
  UpdatePermissionValidator,
  PositiveIdParamsValidator,
};