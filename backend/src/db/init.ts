import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { env } from '../config/env.js';


const {Client} = pg;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function ensureDatabaseExists(connectionString: string): Promise<void>{
    const url = new URL(connectionString);
    const dbName = url.pathname.replace(/^\//,'');
    if(!dbName){
        throw new Error('Database URL must include a name.');
    }

    const adminUrl = new URL(connectionString);
    adminUrl.pathname = '/postgres';

    const adminClient = new Client({connectionString:adminUrl.toString()});
    await adminClient.connect();
    try{
        const res = await adminClient.query(
            'SELECT 1 FROM pg_database WHERE datname = $1',
            [dbName]
        );
        if(res.rowCount === 0){
                    const safeName = dbName.replace(/[^a-zA-Z0-9_]/g,'');
                    await adminClient.query(`CREATE DATABASE "${safeName}"`);
                    console.log(`[db:init] created database "${safeName}"`)
                }
    } finally{
        await adminClient.end();
    }
}

async function applySchema():Promise<void>{
    const schemaPath = path.resolve(__dirname,'../../../schema.sql');
    const schemaSql = await fs.readFile(schemaPath,'utf-8');

    const client = new Client({connectionString:env.DATABASE_URL});
    await client.connect();
    try{
        await client.query(schemaSql);
        console.log(`[db:init] Applied schema for ${schemaPath}`);
    } finally{
        await client.end();
    }
}

applySchema().catch((err)=>{
    console.error(`[db:init] Failed`,err);
    process.exit(1);
})