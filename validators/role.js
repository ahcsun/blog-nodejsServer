const { Rule, LinValidator } = require("@core/validator/lin-validator");

class PositiveIdParamsValidator extends LinValidator {
  constructor() {
    super();
    this.id = new Rule("isInt", "角色ID需要正整数", { min: 1 });
  }
}

class RoleCreateValidator extends LinValidator {
  constructor() {
    super();
    this.name = new Rule("isLength", "角色名称长度2~50", { min: 2, max: 50 });
    this.code = [
      new Rule("isOptional"),
      new Rule("isLength", "角色代码长度2~50", { min: 2, max: 50 }),
    ];
    this.description = new Rule("isOptional");
    this.p_id = [
      new Rule("isOptional"),
      new Rule("isInt", "父角色ID需要正整数", { min: 1 }),
    ];
    this.isCategory = [
      new Rule("isOptional"),
      new Rule("isBoolean", "isCategory必须是布尔值"),
    ];
    this.isDefault = [
      new Rule("isOptional"),
      new Rule("isBoolean", "isDefault必须是布尔值"),
    ];
  }
}

class RoleUpdateValidator extends LinValidator {
  constructor() {
    super();
    this.id = new Rule("isInt", "角色ID需要正整数", { min: 1 });
    this.name = [
      new Rule("isOptional"),
      new Rule("isLength", "角色名称长度2~50", { min: 2, max: 50 }),
    ];
    this.code = [
      new Rule("isOptional"),
      new Rule("isLength", "角色代码长度2~50", { min: 2, max: 50 }),
    ];
    this.description = new Rule("isOptional");
    this.p_id = [
      new Rule("isOptional"),
      new Rule("isInt", "父角色ID需要正整数", { min: 1 }),
    ];
    this.isDefault = [
      new Rule("isOptional"),
      new Rule("isBoolean", "isDefault必须是布尔值"),
    ];
  }
}

class RolePermissionsValidator extends LinValidator {
  constructor() {
    super();
    this.id = new Rule("isInt", "角色ID需要正整数", { min: 1 });
    this.permissionIds = new Rule("isOptional");
  }
}

module.exports = {
  PositiveIdParamsValidator,
  RoleCreateValidator,
  RoleUpdateValidator,
  RolePermissionsValidator,
};