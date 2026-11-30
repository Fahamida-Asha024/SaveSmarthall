import { Router } from "express";
import { pool } from "../../config/db.js";
import asyncHandler from "../../utils/asyncHandler.js";
import HttpError from "../../utils/HttpError.js";
import { CONFIG_RESOURCES } from "../../utils/constants.js";
import { logAction, notifyAdmins } from "../../utils/audit.js";

const router = Router();

const LABEL = { categories: "Category", priorities: "Priority", statuses: "Status" };

router.param("resource", (_req, _res, next, resource) => {
  if (!CONFIG_RESOURCES.includes(resource)) return next(new HttpError(404, "Unknown config resource."));
  next();
});

const itemOut = (r) => ({ id: String(r.id), name: r.name, description: r.description, active: !!r.active });

async function findItem(resource, id) {
  const [rows] = await pool.query("SELECT * FROM config_items WHERE id = ? AND resource = ?", [id, resource]);
  return rows[0] || null;
}

/** GET /admin/config/:resource   Response: Item[] */
router.get(
  "/:resource",
  asyncHandler(async (req, res) => {
    const [rows] = await pool.query("SELECT * FROM config_items WHERE resource = ? ORDER BY id", [req.params.resource]);
    res.json(rows.map(itemOut));
  })
);

/** POST /admin/config/:resource   body: { name, description, active }  -> 201 Item | 409 */
router.post(
  "/:resource",
  asyncHandler(async (req, res) => {
    const { resource } = req.params;
    const name = String(req.body.name ?? "").trim();
    if (!name) throw new HttpError(400, "Name is required.");
    if (name.length > 60) throw new HttpError(400, "Name is too long.");
    const description = resource === "statuses" ? "" : String(req.body.description ?? "").trim().slice(0, 200);
    const active = req.body.active === false ? 0 : 1;

    let result;
    try {
      [result] = await pool.query(
        "INSERT INTO config_items (resource, name, description, active) VALUES (?, ?, ?, ?)",
        [resource, name, description, active]
      );
    } catch (err) {
      if (err.code === "ER_DUP_ENTRY") throw new HttpError(409, `"${name}" already exists.`);
      throw err;
    }
    await logAction(req, `${LABEL[resource]} Created`, result.insertId, `Created ${LABEL[resource].toLowerCase()}: ${name}`);
    res.status(201).json(itemOut(await findItem(resource, result.insertId)));
  })
);

/** PUT /admin/config/:resource/:id   body: { name, description, active }   Response: Item */
router.put(
  "/:resource/:id",
  asyncHandler(async (req, res) => {
    const { resource, id } = req.params;
    const item = await findItem(resource, id);
    if (!item) throw new HttpError(404, "Item not found.");

    const name = req.body.name !== undefined ? String(req.body.name).trim() : item.name;
    if (!name) throw new HttpError(400, "Name is required.");
    if (name.length > 60) throw new HttpError(400, "Name is too long.");
    const description =
      resource === "statuses" || req.body.description === undefined
        ? item.description
        : String(req.body.description).trim().slice(0, 200);
    const active = req.body.active === undefined ? item.active : req.body.active ? 1 : 0;

    try {
      await pool.query("UPDATE config_items SET name = ?, description = ?, active = ? WHERE id = ?", [
        name, description, active, item.id,
      ]);
    } catch (err) {
      if (err.code === "ER_DUP_ENTRY") throw new HttpError(409, `"${name}" already exists.`);
      throw err;
    }

    const toggled = !!item.active !== !!active;
    const noun = LABEL[resource].toLowerCase();
    await logAction(
      req,
      `${LABEL[resource]} Updated`,
      item.id,
      toggled ? `${active ? "Activated" : "Deactivated"} ${noun}: ${name}` : `Updated ${noun}: ${name}`
    );
    if (toggled) {
      await notifyAdmins("system", `${LABEL[resource]} Updated`, `The "${name}" ${noun} was ${active ? "activated" : "deactivated"}.`);
    }
    res.json(itemOut(await findItem(resource, item.id)));
  })
);

/** DELETE /admin/config/:resource/:id  -> 204 */
router.delete(
  "/:resource/:id",
  asyncHandler(async (req, res) => {
    const { resource, id } = req.params;
    const item = await findItem(resource, id);
    if (!item) throw new HttpError(404, "Item not found.");
    await pool.query("DELETE FROM config_items WHERE id = ?", [item.id]);
    await logAction(req, `${LABEL[resource]} Deleted`, item.id, `Deleted ${LABEL[resource].toLowerCase()}: ${item.name}`);
    res.status(204).end();
  })
);

export default router;