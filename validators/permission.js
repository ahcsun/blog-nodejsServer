const { Rule, LinValidator } = require("@core/validator/lin-validator");

class CreatePermissionValidator extends LinValidator {
  constructor() {
    super();
    this.name = new Rule("isLength", "权限名称长度2~50", { min: 2, max: 50 });
    this.code = [
      new Rule("isOptional"),
      new Rule("isLength", "权限代码长度2~100", { min: 2, max: 100 }),
    ];
    this.description = new Rule("isOptional");
    this.module = new Rule("isOptional");
    this.isCategory = [
      new Rule("isOptional"),
      new Rule("isBoolean", "isCategory必须是布尔值"),
    ];
    this.p_id = [
      new Rule("isOptional"),
      new Rule("isInt", "父权限ID需要正整数", { min: 1 }),
    ];
  }
}

class UpdatePermissionValidator extends LinValidator {
  constructor() {
    super();
    this.id = new Rule("isInt", "权限ID需要正整数", { min: 1 });
    this.name = [
      new Rule("isOptional"),
      new Rule("isLength", "权限名称长度2~50", { min: 2, max: 50 }),
    ];
    this.code = [
      new Rule("isOptional"),
      new Rule("isLength", "权限代码长度2~100", { min: 2, max: 100 }),
    ];
    this.description = new Rule("isOptional");
    this.module = new Rule("isOptional");
    this.p_id = [
      new Rule("isOptional"),
      new Rule("isInt", "父权限ID需要正整数", { min: 1 }),
    ];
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