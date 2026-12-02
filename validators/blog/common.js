const { Rule, LinValidator } = require("@core/validator/lin-validator");

class CommentCreateValidator extends LinValidator {
  constructor() {
    super();
    this.content = new Rule("isNotEmpty", "评论内容不能为空");
    this.article_id = new Rule("isInt", "文章ID需要正整数", { min: 1 });
    this.email = new Rule("isEmail", "邮箱格式不正确", { optional: true });
    this.p_id = new Rule("isInt", "父评论ID需要正整数", { min: 1, optional: true });
  }
}

class CommentUpdateValidator extends LinValidator {
  constructor() {
    super();
    this.id = new Rule("isInt", "评论ID需要正整数", { min: 1 });
    this.status = new Rule("isIn", "状态只能是 approved/pending/spam", [["approved", "pending", "spam"]], { optional: true });
    this.content = new Rule("isOptional", "", { optional: true });
  }
}

class CommentListValidator extends LinValidator {
  constructor() {
    super();
    this.page = new Rule("isInt", "page必须是正整数", { min: 1, optional: true, defaultValue: 1 });
    this.page_size = new Rule("isInt", "page_size必须是正整数", { min: 1, max: 100, optional: true, defaultValue: 10 });
    this.article_id = new Rule("isOptional", "", { optional: true });
    this.user_id = new Rule("isOptional", "", { optional: true });
    this.status = new Rule("isOptional", "", { optional: true });
    this.content = new Rule("isOptional", "", { optional: true });
    this.id = new Rule("isOptional", "", { optional: true });
    this.is_replay = new Rule("isOptional", "", { optional: true });
    this.is_article = new Rule("isOptional", "", { optional: true });
    this.is_user = new Rule("isOptional", "", { optional: true });
  }
}

class PositiveIdParamsValidator extends LinValidator {
  constructor() {
    super();
    this.id = new Rule("isInt", "评论ID需要正整数", { min: 1 });
  }
}

module.exports = {
  CommentCreateValidator,
  CommentUpdateValidator,
  CommentListValidator,
  PositiveIdParamsValidator,
};