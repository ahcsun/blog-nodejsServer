const { Rule, LinValidator } = require("@core/validator/lin-validator");

class CommentCreateValidator extends LinValidator {
  constructor() {
    super();
    this.content = new Rule("isNotEmpty", "评论内容不能为空");
    this.article_id = new Rule("isInt", "文章ID需要正整数", { min: 1 });
    this.email = [
      new Rule("isOptional"),
      new Rule("isEmail", "邮箱格式不正确"),
    ];
    this.p_id = [
      new Rule("isOptional"),
      new Rule("isInt", "父评论ID需要正整数", { min: 1 }),
    ];
  }
}

class CommentUpdateValidator extends LinValidator {
  constructor() {
    super();
    this.id = new Rule("isInt", "评论ID需要正整数", { min: 1 });
    this.status = [
      new Rule("isOptional"),
      new Rule("isIn", "状态只能是 approved/pending/spam", ["approved", "pending", "spam"]),
    ];
    this.content = new Rule("isOptional");
  }
}

class CommentListValidator extends LinValidator {
  constructor() {
    super();
    this.page = [
      new Rule("isOptional", "", 1),
      new Rule("isInt", "page必须是正整数", { min: 1 }),
    ];
    this.page_size = [
      new Rule("isOptional", "", 10),
      new Rule("isInt", "page_size必须是正整数", { min: 1, max: 100 }),
    ];
    this.article_id = new Rule("isOptional");
    this.user_id = new Rule("isOptional");
    this.status = new Rule("isOptional");
    this.content = new Rule("isOptional");
    this.id = new Rule("isOptional");
    this.is_replay = new Rule("isOptional");
    this.is_article = new Rule("isOptional");
    this.is_user = new Rule("isOptional");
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