const { Op } = require("sequelize");
const { Album } = require("@models/blog/album");
const { Photo } = require("@models/blog/photo");
const { User } = require("@models/user");

class AlbumDao {
  static async create(data) {
    return await Album.create(data);
  }
  static async update(id, data) {
    const album = await Album.findByPk(id);
    if (!album) throw new global.errs.NotFound("相册不存在");
    return await album.update(data);
  }
  static async destroy(id) {
    const album = await Album.findByPk(id);
    if (!album) throw new global.errs.NotFound("相册不存在");
    await Photo.destroy({ where: { album_id: id } });
    return await album.destroy();
  }
  static async findById(id) {
    const album = await Album.findByPk(id, {
      include: [{ model: User, as: "author", attributes: ["id", "username"] }],
    });
    if (!album) throw new global.errs.NotFound("相册不存在");
    return album;
  }
  static async list(query = {}) {
    const { page = 1, page_size = 10, keyword } = query;
    const filter = {};
    if (keyword) filter.title = { [Op.like]: `%${keyword}%` };
    const result = await Album.findAndCountAll({
      where: filter,
      limit: +page_size,
      offset: (page - 1) * page_size,
      order: [["id", "DESC"]],
      include: [{ model: User, as: "author", attributes: ["id", "username"] }],
      distinct: true,
    });
    const ids = result.rows.map((r) => r.id);
    const counts = ids.length
      ? await Photo.findAll({
          attributes: ["album_id", [Photo.sequelize.fn("COUNT", Photo.sequelize.col("id")), "count"]],
          where: { album_id: { [Op.in]: ids } },
          group: ["album_id"],
          raw: true,
        })
      : [];
    const map = {};
    counts.forEach((c) => (map[c.album_id] = +c.count));
    return {
      list: result.rows.map((r) => ({ ...r.toJSON(), photoCount: map[r.id] || 0 })),
      meta: {
        current_page: +page,
        per_page: +page_size,
        total: result.count,
        total_pages: Math.ceil(result.count / page_size),
      },
    };
  }
}

class PhotoDao {
  static async create(data) {
    return await Photo.create(data);
  }
  static async batchCreate(records) {
    return await Photo.bulkCreate(records);
  }
  static async update(id, data) {
    const photo = await Photo.findByPk(id);
    if (!photo) throw new global.errs.NotFound("照片不存在");
    return await photo.update(data);
  }
  static async destroy(id) {
    const photo = await Photo.findByPk(id);
    if (!photo) throw new global.errs.NotFound("照片不存在");
    return await photo.destroy();
  }
  static async destroyByIds(ids) {
    return await Photo.destroy({ where: { id: { [Op.in]: ids } } });
  }
  static async listByAlbum(albumId) {
    return await Photo.findAll({ where: { album_id: albumId }, order: [["taken_at", "DESC"], ["id", "DESC"]] });
  }
}

class AlbumService {
  static async create(req) {
    const body = req.v.get("body");
    return await AlbumDao.create({
      title: body.title,
      description: body.description || null,
      cover: body.cover || null,
      user_id: req.auth.uid,
    });
  }
  static async update(req) {
    const id = req.v.get("path.id");
    const body = req.v.get("body");
    const data = {};
    if (body.title !== undefined) data.title = body.title;
    if (body.description !== undefined) data.description = body.description;
    if (body.cover !== undefined) data.cover = body.cover;
    return await AlbumDao.update(id, data);
  }
  static async destroy(req) {
    const id = req.v.get("body.id");
    await AlbumDao.destroy(id);
    return { id };
  }
  static async detail(req) {
    const id = req.v.get("path.id");
    const album = await AlbumDao.findById(id);
    const photos = await PhotoDao.listByAlbum(id);
    return { ...album.toJSON(), photos };
  }
  static async list(req) {
    const query = req.v.get("query");
    return await AlbumDao.list(query);
  }
}

class PhotoService {
  static async create(req) {
    const body = req.v.get("body");
    const album = await Album.findByPk(body.album_id);
    if (!album) throw new global.errs.NotFound("相册不存在");
    return await PhotoDao.create({
      album_id: body.album_id,
      url: body.url,
      title: body.title || null,
      taken_at: body.taken_at || null,
      user_id: req.auth.uid,
    });
  }

  // 批量创建：一次请求插入多条记录
  static async batchCreate(req) {
    const body = req.v.get("body");
    const { album_id, urls, title, taken_at } = body;
    const album = await Album.findByPk(album_id);
    if (!album) throw new global.errs.NotFound("相册不存在");
    const records = urls.map((url) => ({
      album_id,
      url,
      title: title || null,
      taken_at: taken_at || null,
      user_id: req.auth.uid,
    }));
    return await PhotoDao.batchCreate(records);
  }

  // 批量删除：删除某个拍摄时间组下所有照片
  static async batchDelete(req) {
    const body = req.v.get("body");
    const { ids } = body;
    if (!ids || !ids.length) {
      throw new global.errs.ParametersException("ids 不能为空");
    }
    return await PhotoDao.destroyByIds(ids);
  }

  static async update(req) {
    const id = req.v.get("path.id");
    const body = req.v.get("body");
    const data = {};
    if (body.title !== undefined) data.title = body.title;
    if (body.taken_at !== undefined) data.taken_at = body.taken_at;
    return await PhotoDao.update(id, data);
  }
  static async destroy(req) {
    const id = req.v.get("body.id");
    await PhotoDao.destroy(id);
    return { id };
  }
}

module.exports = { AlbumDao, PhotoDao, AlbumService, PhotoService };