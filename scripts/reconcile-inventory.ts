import path from 'node:path';
import Database from 'better-sqlite3';
import {reconcileInventory} from '../lib/inventoryReconciliation';

const directory=process.env.KEENVENTORY_DATA_DIR || path.join(process.cwd(),'data');
const db=new Database(path.join(directory,'keenventory.db'),{readonly:true,fileMustExist:true});
try {
 const issues=reconcileInventory(db);
 process.stdout.write(JSON.stringify({issues},null,2)+'\n');
 if(issues.length)process.exitCode=1;
} finally {db.close();}
