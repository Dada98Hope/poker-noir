// There are no email addresses, so the person running the server resets forgotten passwords:
//   npm run reset-password -- <nickname>
import { randomBytes } from 'node:crypto';
import { DB_PATH } from './config.js';
import { openDb } from './db.js';
import { hashPassword } from './auth.js';

const nick = process.argv[2];
const db = openDb(DB_PATH);
const user = nick && db.q.userByNick.get(nick);
if (!user) {
  console.error(nick ? `No account called "${nick}".` : 'Usage: npm run reset-password -- <nickname>');
  process.exitCode = 1;
} else {
  const pass = randomBytes(9).toString('base64url');
  db.q.setPass.run(await hashPassword(pass), user.id);
  db.q.dropUserSessions.run(user.id);
  console.log(`Temporary password for ${user.nick}: ${pass}\nThey can change it under Account once signed in.`);
}
db.close();
