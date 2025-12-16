const { Rule, LinValidator } = require("@core/validator/lin-validator");
const { CategoryDao } = require("@service/blog/category");
const { limitSpecialCharacters } = require("@lib/validate");

const categoryDao = new CategoryDao();

//基类
const CategoryValidator = (Superclass) => class extends Superclass {
  constructor() {
    super();
    this.name = [
      new Rule("isNotEmpty", "分类名称不能为空"),
      new Rule(limitSpecialCharacters, "分类名称不能包含特殊字符"),
    ];
    this.sort_order = [
      new Rule("isNotEmpty", "排序不能为空"),
      new Rule("isInt", "排序需要正整数", { min: 1 }),
    ];
  }
}

// 通过id字段检查是否存在分类 更新 删除
const PositiveIdParamsValidator = (Superclass) =>  class extends Superclass {
  constructor() {
    super();
    this.id = [
      new Rule("isNotEmpty", "分类ID不能为空"),
      new Rule("isInt", "分类ID需要正整数", { min: 1 }),
    ];
  }

  async checkCategoryById() {
    if (!(await categoryDao.isExist(this.data.body.id, "id"))) {
      // 如果不存在，抛出存在信息
      throw new global.errs.Existing("没有找到相关分类");
    }
  }
}

//创建
class createCategoryValidator extends CategoryValidator(LinValidator) {
  //通过name字段检查分类是否存在 创建
  async checkCategoryByName() {
    if (await categoryDao.isExist(this.data.body.name, "name")) {
      // 如果存在，抛出存在信息
      throw new global.errs.Existing("分类已存在");
    }
  }
}

//更新
class updateCategoryValidator extends PositiveIdParamsValidator(CategoryValidator(LinValidator)) {
  //通过id排除当前更新数据，查询name字段检查分类是否存在 创建
  async checkCategoryNeIdToName() {
    const { id , name } = this.data.body;
    if (await categoryDao.isExist({ id, name },'id,name')) {
      // 如果存在，抛出存在信息
      throw new global.errs.Existing("当前修改的分类已存在");
    }
  }
};

module.exports = {
  createCategoryValidator: new createCategoryValidator(),
  updateCategoryValidator: new updateCategoryValidator(),
  positiveIdParamsValidator: new (PositiveIdParamsValidator(LinValidator))
};
