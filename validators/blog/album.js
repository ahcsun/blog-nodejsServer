const { Rule, LinValidator } = require("@core/validator/lin-validator");

class AlbumCreateValidator extends LinValidator {
  constructor() {
    super();
    this.title = new Rule("isLength", "相册标题长度1~100", { min: 1, max: 100 });
    this.description = new Rule("isOptional");
    this.cover = new Rule("isOptional");
  }
}

class AlbumUpdateValidator extends LinValidator {
  constructor() {
    super();
    this.id = new Rule("isInt", "相册id需要正整数", { min: 1 });
    this.title = [new Rule("isOptional"), new Rule("isLength", "标题长度1~100", { min: 1, max: 100 })];
    this.description = new Rule("isOptional");
    this.cover = new Rule("isOptional");
  }
}

// 创建照片组（一次批量上传）
class PhotoGroupCreateValidator extends LinValidator {
  constructor() {
    super();
    this.album_id = new Rule("isInt", "相册id需要正整数", { min: 1 });
    this.urls = new Rule("isNotEmpty", "urls 不能为空");
    this.title = new Rule("isOptional");
    this.upload_time = new Rule("isOptional");
  }
}

// 更新照片组（标题、上传时间）
class PhotoGroupUpdateValidator extends LinValidator {
  constructor() {
    super();
    this.id = new Rule("isInt", "组id需要正整数", { min: 1 });
    this.title = new Rule("isOptional");
    this.upload_time = new Rule("isOptional");
  }
}

// 更新单张照片（拍摄时间、标题）
class PhotoUpdateValidator extends LinValidator {
  constructor() {
    super();
    this.id = new Rule("isInt", "照片id需要正整数", { min: 1 });
    this.title = new Rule("isOptional");
    this.taken_at = new Rule("isOptional");
  }
}

class AlbumListValidator extends LinValidator {
  constructor() {
    super();
    this.page = [new Rule("isOptional", "", 1), new Rule("isInt", "page需要正整数", { min: 1 })];
    this.page_size = [new Rule("isOptional", "", 10), new Rule("isInt", "page_size需要正整数", { min: 1, max: 100 })];
    this.keyword = new Rule("isOptional");
  }
}

class PositiveIdParamsValidator extends LinValidator {
  constructor() {
    super();
    this.id = new Rule("isInt", "id需要正整数", { min: 1 });
  }
}

module.exports = {
  AlbumCreateValidator,
  AlbumUpdateValidator,
  PhotoGroupCreateValidator,
  PhotoGroupUpdateValidator,
  PhotoUpdateValidator,
  AlbumListValidator,
  PositiveIdParamsValidator,
};