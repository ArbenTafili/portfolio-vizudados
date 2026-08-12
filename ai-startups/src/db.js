// Boilerplate DuckDB-wasm seguindo o padrão da aula 03 / 07.
// Inicializa o DB no navegador e expõe um método query() que devolve
// um array de objetos JS (cada linha vira { coluna: valor, ... }).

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

    // Carrega o CSV servido pelo Vite (data/ai-startups.csv -> /ai-startups.csv)
    // como uma tabela DuckDB, para depois fazer agregações em SQL.
    async loadCsv(url, table) {
        const res = await fetch(url);
        const buf = new Uint8Array(await res.arrayBuffer());
        await this.db.registerFileBuffer(`${table}.csv`, buf);
        await this.conn.query(`
            CREATE TABLE ${table} AS
            SELECT * FROM read_csv_auto('${table}.csv', header=true);
        `);
    }

    async query(sql) {
        const r = await this.conn.query(sql);
        return r.toArray().map(row => row.toJSON());
    }
}
