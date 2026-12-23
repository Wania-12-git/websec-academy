
require('dotenv').config();

const bcrypt = require('bcrypt');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const readline = require('readline/promises');
const db = require('../server/config/database');

const EXPECTED_USERS = [
  { id: 1, name: 'Hey', role: 'student' },
  { id: 2, name: 'Mr.Collins', role: 'teacher' },
  { id: 3, name: 'wew', role: 'student' },
  { id: 4, name: 'CSRF Smoke', role: 'student' },
  { id: 5, name: 'Job Tracker', role: 'student' },
  { id: 6, name: 'Ambreen Wania', role: 'teacher' },
  { id: 7, name: 'Job Tracker', role: 'student' },
  { id: 8, name: 'Abul', role: 'admin' }
];

function makePassword() {
  return crypto.randomBytes(24).toString('base64url');
}

function csv(value) {
  return `"${String(value).replace(/"/g, '""')}"`;
}

async function main() {
  const databaseUrl = new URL(process.env.DATABASE_URL);
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  let client;
  let credentialsPath;
  let committed = false;

  try {
    console.log('\nWEBSEC ACADEMY — PASSWORD RESET');
    console.log('--------------------------------');
    console.log(`Database host: ${databaseUrl.hostname}`);
    console.log(`Database name: ${databaseUrl.pathname.slice(1)}`);
    console.log(`Expected accounts: ${EXPECTED_USERS.length}`);
    console.log('\nOnly password_hash values will be changed.');

    const confirmation = await rl.question(
      '\nType RESET ALL 8 PASSWORDS to continue: '
    );

    if (confirmation !== 'RESET ALL 8 PASSWORDS') {
      console.log('\nCancelled. Nothing was changed.');
      return;
    }

    client = await db.connect();

    await client.query('BEGIN');

    const result = await client.query(`
      SELECT id, name, email, role
      FROM users
      ORDER BY id
      FOR UPDATE
    `);

    const actualUsers = result.rows;

    if (actualUsers.length !== EXPECTED_USERS.length) {
      throw new Error(
        `Expected 8 accounts, but found ${actualUsers.length}. No changes made.`
      );
    }

    for (let i = 0; i < EXPECTED_USERS.length; i++) {
      const expected = EXPECTED_USERS[i];
      const actual = actualUsers[i];

      if (
        Number(actual.id) !== expected.id ||
        actual.name !== expected.name ||
        actual.role !== expected.role
      ) {
        throw new Error(
          `Account verification failed at ID ${expected.id}. No changes made.`
        );
      }
    }

    console.log('\nAll eight accounts verified.');

    const credentials = [];

    for (const user of actualUsers) {
      const password = makePassword();
      const passwordHash = await bcrypt.hash(password, 12);

      const verification = await bcrypt.compare(password, passwordHash);

      if (!verification) {
        throw new Error(`Password verification failed for account ${user.id}.`);
      }

      await client.query(
        'UPDATE users SET password_hash = $1 WHERE id = $2',
        [passwordHash, user.id]
      );

      credentials.push({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        password
      });
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');

    credentialsPath = path.join(
      __dirname,
      `websec-passwords-${timestamp}.txt`
    );

    const fileContent = [
      'WEBSEC ACADEMY — TEMPORARY ACCOUNT PASSWORDS',
      `Generated: ${new Date().toISOString()}`,
      '',
      'Keep this file private. Do not upload or share it.',
      'Change each password after logging in, if password changing is available.',
      '',
      ...credentials.map(user => [
        `Account ID: ${user.id}`,
        `Name: ${user.name}`,
        `Email: ${user.email}`,
        `Role: ${user.role}`,
        `Temporary password: ${user.password}`,
        ''
      ].join('\n'))
    ].join('\n');

    fs.writeFileSync(credentialsPath, fileContent, {
      encoding: 'utf8',
      flag: 'wx',
      mode: 0o600
    });

    await client.query('COMMIT');
    committed = true;

    console.log('\nSUCCESS: All eight passwords have been reset.');
    console.log(`Credentials saved locally to:\n${credentialsPath}`);
    console.log('\nAccount IDs, names, emails, and roles were not changed.');
    console.log('Learning data was not modified.');
  } catch (error) {
    if (client && !committed) {
      try {
        await client.query('ROLLBACK');
      } catch {
        console.error('Warning: rollback could not be confirmed.');
      }
    }

    if (!committed && credentialsPath && fs.existsSync(credentialsPath)) {
      fs.unlinkSync(credentialsPath);
    }

    console.error('\nPASSWORD RESET FAILED');
    console.error(error.message);
    console.error('Do not assume any passwords were changed.');
    process.exitCode = 1;
  } finally {
    rl.close();

    if (client) {
      client.release();
    }

    await db.end();
  }
}

main();
