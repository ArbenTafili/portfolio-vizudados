// DuckDB-wasm — boilerplate idêntico aos outros redesigns (dialeto explícito
// no read_csv para escapar do auto-sniff que tropeça em CSVs pequenos em
// versões antigas do duckdb-wasm).

import * as duckdb from '@duckdb/duckdb-wasm';
import duckdb_wasm from '@duckdb/duckdb-wasm/dist/duckdb-mvp.wasm?url';
import mvp_worker from '@duckdb/duckdb-wasm/dist/duckdb-browser-mvp.worker.js?url';
import duckdb_wasm_eh from '@duckdb/duckdb-wasm/dist/duckdb-eh.wasm?url';
import eh_worker from '@duckdb/duckdb-wasm/dist/duckdb-browser-eh.worker.js?url';

const BUNDLES = {
    mvp: { mainModule: duckdb_wasm, mainWorker: mvp_worker },
    eh:  { mainModule: duckdb_wasm_eh, mainWorker: eh_worker },
};

export class DB {
    async init() {
        const bundle = await duckdb.selectBundle(BUNDLES);
        const worker = new Worker(bundle.mainWorker);
        const logger = new duckdb.ConsoleLogger();
        this.db = new duckdb.AsyncDuckDB(logger, worker);
        await this.db.instantiate(bundle.mainModule, bundle.pthreadWorker);
        this.conn = await this.db.connect();
    }

    async loadCsv(url, table) {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status} ao buscar ${url}`);
        const buf = new Uint8Array(await res.arrayBuffer());
        if (buf.byteLength === 0) throw new Error(`CSV ${url} veio vazio`);
        await this.db.registerFileBuffer(`${table}.csv`, buf);
        await this.conn.query(`
            CREATE TABLE ${table} AS
            SELECT * FROM read_csv(
                '${table}.csv',
                header=true,
                delim=',',
                quote='"',
                escape='"',
                strict_mode=false
            );
        `);
    }

    async query(sql) {
        const r = await this.conn.query(sql);
        return r.toArray().map(row => row.toJSON());
    }
}
