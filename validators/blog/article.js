const { Rule, LinValidator } = require("@core/validator/lin-validator");
const { limitSpecialCharacters } = require("@lib/validate");

const { CategoryDao } = require("@service/blog/category");
const { ArticleDao } = require("@service/blog/article");

const articleDao = new ArticleDao();
const categoryDao = new CategoryDao();

class PositiveIdParamsValidator extends LinValidator {
  constructor() {
    super();
    this.id = [
      new Rule('isOptional'),
      new Rule("isInt", "文章ID需要正整数", { min: 1 })
    ];
  }
 
  async checkArticleById() {
    // 检查是否存在文章
    if (!await articleDao.isExist(this.data.body.id, "id")) {
       throw new global.errs.Existing("没有找到相关文章");
    }
  }
}

class ArticleValidator extends PositiveIdParamsValidator {
  constructor() {
    super();
    this.title = [
      new Rule("isNotEmpty", "文章标题不能为空"),
      new Rule(limitSpecialCharacters, "文章标题不能包含特殊字符"),
    ];
    this.description = [
      new Rule("isNotEmpty", "文章简介不能为空"),
      new Rule(limitSpecialCharacters, "文章简介不能包含特殊字符"),
    ];
    this.seo_keyword = [
      new Rule("isNotEmpty", "文章关键字不能为空"),
      new Rule(limitSpecialCharacters, "文章关键字不能包含特殊字符"),
    ];
    this.status = [
      new Rule("isNotEmpty", "文章展示状态不能为空"),
      new Rule("isInt", "文章展示状态需要0或者1的正整数",{ min: 0, max: 1 }),
    ];
    this.category_id = [
      new Rule("isNotEmpty", "文章分类不能为空"),
      new Rule("isInt", "文章分类要正整数", { min: 1 }),
    ];
    this.sort_order = [
      new Rule("isNotEmpty", "文章排序不能为空"),
      new Rule("isInt", "文章排序需要正整数", { min: 1 }),
    ];
    this.content = [new Rule("isNotEmpty", "文章内容不能为空")];
  }

  async checkCategoryById() {
    // 检查是否存在分类
    if (!(await categoryDao.isExist(this.data.body.category_id, "id"))) {
      throw new global.errs.Existing("没有找到相关分类");
    }
  }

  async checkArticleByname() {
    // 检查是否存在文章
    if (await articleDao.isExist(this.data.body.title, "title")) {
      throw new global.errs.Existing("文章已存在");
    }
  }

  //通过id排除当前更新数据，查询title字段是否存在
  async checkArticleNeIdToName() {
    const { id , title } = this.data.body;
    if (await articleDao.isExist({ id, title },'id,title')) {
      // 如果存在，抛出存在信息
      throw new global.errs.Existing("文章标题名称已被占用");
    }
  }

}

module.exports = {
  ArticleValidator,
  PositiveIdParamsValidator,
};
