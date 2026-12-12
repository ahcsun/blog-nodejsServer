const { Rule, LinValidator } = require("@core/validator/lin-validator");

class ArticleValidator extends LinValidator {
  constructor() {
    super();
    this.title = new Rule("isLength", "文章标题长度1~255", { min: 1, max: 255 });
    this.description = new Rule("isLength", "文章简介长度1~500", { min: 1, max: 500 });
    this.seo_keyword = new Rule("isLength", "SEO关键字长度1~500", { min: 1, max: 500 });
    this.img_url = new Rule("isOptional");
    this.content = new Rule("isNotEmpty", "文章内容不能为空");
    this.tocList = new Rule("isOptional");
    this.sort_order = [new Rule("isOptional", "", 1), new Rule("isInt", "排序需要正整数", { min: 1 })];
    this.status = [new Rule("isOptional"), new Rule("isIn", "状态非法", ["published", "draft", "pending", "reviewing", "rejected"])];
    this.comment_switch = [new Rule("isOptional"), new Rule("isInt", "评论开关只能是0或1", { min: 0, max: 1 })];
    this.category_id = new Rule("isInt", "分类ID需要正整数", { min: 1 });
  }
}

class ArticleUpdateValidator extends LinValidator {
  constructor() {
    super();
    this.id = new Rule("isInt", "文章ID需要正整数", { min: 1 });
    this.title = [new Rule("isOptional"), new Rule("isLength", "文章标题长度1~255", { min: 1, max: 255 })];
    this.description = [new Rule("isOptional"), new Rule("isLength", "文章简介长度1~500", { min: 1, max: 500 })];
    this.seo_keyword = [new Rule("isOptional"), new Rule("isLength", "SEO关键字长度1~500", { min: 1, max: 500 })];
    this.img_url = new Rule("isOptional");
    this.content = new Rule("isOptional");
    this.review_comment = [new Rule("isOptional"), new Rule("isLength", "审核意见不超过500字", { max: 500 })];
    this.tocList = new Rule("isOptional");
    this.sort_order = [new Rule("isOptional"), new Rule("isInt", "排序需要正整数", { min: 1 })];
    this.status = [new Rule("isOptional"), new Rule("isIn", "状态非法", ["published", "draft", "pending", "reviewing", "rejected"])];
    this.comment_switch = [new Rule("isOptional"), new Rule("isInt", "评论开关只能是0或1", { min: 0, max: 1 })];
    this.category_id = [new Rule("isOptional"), new Rule("isInt", "分类ID需要正整数", { min: 1 })];
  }
}

class ArticleListValidator extends LinValidator {
  constructor() {
    super();
    this.page = [new Rule("isOptional", "", 1), new Rule("isInt", "page必须是正整数", { min: 1 })];
    this.limit = [new Rule("isOptional", "", 10), new Rule("isInt", "limit必须是正整数", { min: 1, max: 100 })];
    this.sort = new Rule("isOptional");
    this.status = new Rule("isOptional");
    this.keyword = new Rule("isOptional");
    this.category_id = new Rule("isOptional");
    // 归档年月过滤
    this.year = new Rule("isOptional");
    this.month = new Rule("isOptional");
  }
}

class PositiveIdParamsValidator extends LinValidator {
  constructor() {
    super();
    this.id = new Rule("isInt", "文章ID需要正整数", { min: 1 });
  }
}

module.exports = {
  ArticleValidator,
  ArticleUpdateValidator,
  ArticleListValidator,
  PositiveIdParamsValidator,
};