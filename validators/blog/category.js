const { Rule, LinValidator } = require("@core/validator/lin-validator");
const { limitSpecialCharacters } = require("@lib/validate");

// 分类格式校验（只做格式，查库校验在 service 层）
class CreateCategoryValidator extends LinValidator {
  constructor() {
    super();
    this.name = [
      new Rule("isNotEmpty", "分类名称不能为空"),
      new Rule(limitSpecialCharacters, "分类名称不能包含特殊字符"),
    ];
    this.sort_order = [
      new Rule("isOptional", "", 1),
      new Rule("isInt", "排序需要正整数", { min: 1 }),
    ];
    this.p_id = [
      new Rule("isOptional"),
      new Rule("isInt", "父分类ID需要正整数", { min: 1 }),
    ];
  }
}

class UpdateCategoryValidator extends LinValidator {
  constructor() {
    super();
    this.id = [
      new Rule("isNotEmpty", "分类ID不能为空"),
      new Rule("isInt", "分类ID需要正整数", { min: 1 }),
    ];
    this.name = [
      new Rule("isNotEmpty", "分类名称不能为空"),
      new Rule(limitSpecialCharacters, "分类名称不能包含特殊字符"),
    ];
    this.sort_order = [
      new Rule("isOptional"),
      new Rule("isInt", "排序需要正整数", { min: 1 }),
    ];
    this.status = [
      new Rule("isOptional"),
      new Rule("isInt", "状态只能是0或1", { min: 0, max: 1 }),
    ];
    this.p_id = [
      new Rule("isOptional"),
      new Rule("isInt", "父分类ID需要正整数", { min: 1 }),
    ];
  }
}

class PositiveIdParamsValidator extends LinValidator {
  constructor() {
    super();
    this.id = [
      new Rule("isNotEmpty", "分类ID不能为空"),
      new Rule("isInt", "分类ID需要正整数", { min: 1 }),
    ];
  }
}

module.exports = {
  CreateCategoryValidator,
  UpdateCategoryValidator,
  PositiveIdParamsValidator,
};