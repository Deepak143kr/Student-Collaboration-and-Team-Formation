const { pool } = require('../config/db');

/**
 * Batch-loads skills for multiple users or projects using a single query.
 * Returns a Map<id, Array<{id, name}>>.
 *
 * @param {'user'|'project'} kind
 * @param {number[]} ids
 */
async function batchLoadSkills(kind, ids) {
  if (!ids || ids.length === 0) return new Map();

  const unique = [...new Set(ids)];

  let sql, joinCol;
  if (kind === 'user') {
    sql = `SELECT us.user_id AS owner_id, s.id, s.name
           FROM user_skills us
           INNER JOIN skills s ON s.id = us.skill_id
           WHERE us.user_id IN (?)
           ORDER BY s.name`;
    joinCol = 'owner_id';
  } else {
    sql = `SELECT prs.project_id AS owner_id, s.id, s.name
           FROM project_required_skills prs
           INNER JOIN skills s ON s.id = prs.skill_id
           WHERE prs.project_id IN (?)
           ORDER BY s.name`;
    joinCol = 'owner_id';
  }

  const [rows] = await pool.query(sql, [unique]);

  const map = new Map();
  for (const id of unique) map.set(id, []);
  for (const row of rows) {
    const ownerId = Number(row[joinCol]);
    if (!map.has(ownerId)) map.set(ownerId, []);
    map.get(ownerId).push({ id: Number(row.id), name: row.name });
  }
  return map;
}

module.exports = { batchLoadSkills };
