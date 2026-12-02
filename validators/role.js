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
    this.code = new Rule("isLength", "角色代码长度2~50", { min: 2, max: 50, optional: true });
    this.description = new Rule("isOptional", "", { optional: true });
    this.p_id = new Rule("isInt", "父角色ID需要正整数", { min: 1, optional: true });
    this.isCategory = new Rule("isBoolean", "isCategory必须是布尔值", { optional: true });
    this.isDefault = new Rule("isBoolean", "isDefault必须是布尔值", { optional: true });
  }
}

class RoleUpdateValidator extends LinValidator {
  constructor() {
    super();
    this.id = new Rule("isInt", "角色ID需要正整数", { min: 1 });
    this.name = new Rule("isLength", "角色名称长度2~50", { min: 2, max: 50, optional: true });
    this.code = new Rule("isLength", "角色代码长度2~50", { min: 2, max: 50, optional: true });
    this.description = new Rule("isOptional", "", { optional: true });
    this.p_id = new Rule("isInt", "父角色ID需要正整数", { min: 1, optional: true });
    this.isDefault = new Rule("isBoolean", "isDefault必须是布尔值", { optional: true });
  }
}

class RolePermissionsValidator extends LinValidator {
  constructor() {
    super();
    this.id = new Rule("isInt", "角色ID需要正整数", { min: 1 });
    this.permissionIds = new Rule("isOptional", "", { optional: true });
  }
}

module.exports = {
  PositiveIdParamsValidator,
  RoleCreateValidator,
  RoleUpdateValidator,
  RolePermissionsValidator,
};