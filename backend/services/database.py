"""
Database connection helper.
Shared ThreadedConnectionPool — reuses connections across requests.
"""
import os
import threading
import psycopg2
import psycopg2.pool
from psycopg2.extras import RealDictCursor

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://localhost:5432/steeves_capstone")

_pool = None
_pool_lock = threading.Lock()


def _get_pool():
    """Create the pool on first use, so the app can start while the database is asleep."""
    global _pool
    with _pool_lock:
        if _pool is None:
            _pool = psycopg2.pool.ThreadedConnectionPool(
                minconn=1,
                maxconn=10,
                dsn=DATABASE_URL,
                connect_timeout=10,
                tcp_user_timeout=10000,
            )
        return _pool


def get_db():
    """
    Borrow a live connection from the pool.
    Serverless Postgres drops idle connections when it scales to zero, so check
    the connection first and replace it if the server has closed it.
    """
    pool = _get_pool()
    conn = pool.getconn()
    try:
        with conn.cursor() as cur:
            cur.execute("SELECT 1")
        return conn
    except (psycopg2.OperationalError, psycopg2.InterfaceError):
        pool.putconn(conn, close=True)
        return pool.getconn()


def _return(conn):
    """Return a connection to the pool."""
    _get_pool().putconn(conn)


def query(sql, params=None):
    """Execute a SELECT and return results as a list of dicts."""
    conn = get_db()
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(sql, params)
            return cur.fetchall()
    finally:
        _return(conn)


def query_one(sql, params=None):
    """Execute a SELECT and return the first row, or None."""
    results = query(sql, params)
    return results[0] if results else None


def execute(sql, params=None):
    """Execute a write query (INSERT, UPDATE, DELETE)."""
    conn = get_db()
    try:
        with conn.cursor() as cur:
            cur.execute(sql, params)
            conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        _return(conn)
