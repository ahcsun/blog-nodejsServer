const { Rule, LinValidator } = require("@core/validator/lin-validator");

class ArticleValidator extends LinValidator {
  constructor() {
    super();
    this.title = new Rule("isLength", "文章标题长度1~255", { min: 1, max: 255 });
    this.description = new Rule("isLength", "文章简介长度1~500", { min: 1, max: 500 });
    this.seo_keyword = new Rule("isLength", "SEO关键字长度1~500", { min: 1, max: 500 });
    this.img_url = new Rule("isOptional", "", { optional: true });
    this.content = new Rule("isNotEmpty", "文章内容不能为空");
    this.tocList = new Rule("isOptional", "", { optional: true });
    this.sort_order = new Rule("isInt", "排序需要正整数", { min: 1, optional: true, defaultValue: 1 });
    this.status = new Rule("isIn", "状态只能是 published/draft/pending", [["published", "draft", "pending"]], { optional: true });
    this.comment_switch = new Rule("isInt", "评论开关只能是0或1", { min: 0, max: 1, optional: true });
    this.category_id = new Rule("isInt", "分类ID需要正整数", { min: 1 });
  }
}

class ArticleUpdateValidator extends LinValidator {
  constructor() {
    super();
    this.id = new Rule("isInt", "文章ID需要正整数", { min: 1 });
    this.title = new Rule("isLength", "文章标题长度1~255", { min: 1, max: 255, optional: true });
    this.description = new Rule("isLength", "文章简介长度1~500", { min: 1, max: 500, optional: true });
    this.seo_keyword = new Rule("isLength", "SEO关键字长度1~500", { min: 1, max: 500, optional: true });
    this.img_url = new Rule("isOptional", "", { optional: true });
    this.content = new Rule("isOptional", "", { optional: true });
    this.tocList = new Rule("isOptional", "", { optional: true });
    this.sort_order = new Rule("isInt", "排序需要正整数", { min: 1, optional: true });
    this.status = new Rule("isIn", "状态只能是 published/draft/pending", [["published", "draft", "pending"]], { optional: true });
    this.comment_switch = new Rule("isInt", "评论开关只能是0或1", { min: 0, max: 1, optional: true });
    this.category_id = new Rule("isInt", "分类ID需要正整数", { min: 1, optional: true });
  }
}

class PositiveIdParamsValidator extends LinValidator {
  constructor() {
    super();
    this.id = new Rule("isInt", "文章ID需要正整数", { min: 1 });
  }
}

class ArticleListValidator extends LinValidator {
  constructor() {
    super();
    this.page = new Rule("isInt", "page必须是正整数", { min: 1, optional: true, defaultValue: 1 });
    this.limit = new Rule("isInt", "limit必须是正整数", { min: 1, max: 100, optional: true, defaultValue: 10 });
    this.status = new Rule("isOptional", "", { optional: true });
    this.keyword = new Rule("isOptional", "", { optional: true });
    this.category_id = new Rule("isOptional", "", { optional: true });
  }
}

module.exports = {
  ArticleValidator,
  ArticleUpdateValidator,
  PositiveIdParamsValidator,
  ArticleListValidator,
};