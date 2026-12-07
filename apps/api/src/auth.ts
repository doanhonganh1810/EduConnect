import 'dotenv/config';
import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { pool } from './db/pool.js';

export type Role = 'admin' | 'teacher' | 'parent' | 'student';
export type AuthUser = { id: number; role: Role; email: string; fullName: string; teacherId?: number; parentId?: number; studentId?: number };
declare global { namespace Express { interface Request { user?: AuthUser } } }
const secret = process.env.JWT_SECRET ?? 'development-only-change-this-secret';

export async function authenticate(req: Request, res: Response, next: NextFunction) {
  try {
    const token = req.headers.authorization?.replace(/^Bearer\s+/i,'');
    if (!token) return res.status(401).json({ message: 'Vui lòng đăng nhập để tiếp tục.' });
    const payload = jwt.verify(token, secret) as { sub: string };
    const { rows } = await pool.query(`SELECT u.id,u.email,u.full_name,r.code AS role,t.id AS teacher_id,p.id AS parent_id,s.id AS student_id
      FROM users u JOIN roles r ON r.id=u.role_id LEFT JOIN teachers t ON t.user_id=u.id LEFT JOIN parents p ON p.user_id=u.id LEFT JOIN students s ON s.user_id=u.id
      WHERE u.id=$1 AND u.status='active'`, [payload.sub]);
    if (!rows[0]) return res.status(401).json({ message: 'Tài khoản không hợp lệ hoặc đã bị khóa.' });
    req.user = { id: rows[0].id, email: rows[0].email, fullName: rows[0].full_name, role: rows[0].role, teacherId: rows[0].teacher_id ?? undefined, parentId: rows[0].parent_id ?? undefined, studentId: rows[0].student_id ?? undefined };
    next();
  } catch { res.status(401).json({ message: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.' }); }
}

export function allow(...roles: Role[]) { return (req: Request,res: Response,next: NextFunction) => req.user && roles.includes(req.user.role) ? next() : res.status(403).json({ message: 'Bạn không có quyền thực hiện thao tác này.' }); }
export function tokenFor(user: AuthUser) { return jwt.sign({ sub: String(user.id) }, secret, { expiresIn: '8h' }); }
