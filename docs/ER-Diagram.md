# ER Diagram - Multi-Warehouse Inventory Management System

```mermaid
erDiagram

    users {
        bigint id PK
        varchar(200) name "NOT NULL"
        varchar(200) email UK "NOT NULL"
        varchar(20) role "NOT NULL; check: admin, staff"
    }

    products {
        bigint id PK
        varchar(50) sku UK "NOT NULL"
        varchar(200) name "NOT NULL"
        varchar(50) unit "NOT NULL"
        bigint reorder_point "NOT NULL; default 0; check >= 0"
        boolean is_active "NOT NULL; default true"
    }

    warehouses {
        bigint id PK
        varchar(50) code UK "NOT NULL"
        varchar(200) name "NOT NULL"
        boolean is_active "NOT NULL; default true"
    }

    stock_balances {
        bigint id PK
        bigint product_id FK "NOT NULL; composite UK"
        bigint warehouse_id FK "NOT NULL; composite UK; idx_balances_warehouse"
        bigint quantity "NOT NULL; default 0; check >= 0"
    }

    stock_documents {
        bigint id PK
        varchar(50) doc_no UK "NOT NULL"
        varchar(50) type "NOT NULL; check: receive, issue, transfer, adjust, reversal"
        bigint created_by FK "NOT NULL"
        timestamptz created_at "NOT NULL"
        bigint reverses_id FK,UK "NULLABLE; unique"
    }

    stock_movements {
        bigint id PK
        bigint document_id FK "NOT NULL; idx_movements_document"
        bigint product_id FK "NOT NULL; idx_movements_product_created"
        bigint warehouse_id FK "NOT NULL; idx_movements_warehouse_created"
        bigint quantity_change "NOT NULL; check <> 0"
        timestamptz created_at "NOT NULL; included in composite indexes"
    }

    %% All FKs: ON UPDATE CASCADE, ON DELETE RESTRICT
    %% App rule (not enforced by DB): each stock_document must have >= 1 stock_movement

    products ||--o{ stock_balances : has_balance_in
    warehouses ||--o{ stock_balances : stores

    users ||--o{ stock_documents : performs
    stock_documents |o--o| stock_documents : reverses

    stock_documents ||--o{ stock_movements : contains
    products ||--o{ stock_movements : moved_in
    warehouses ||--o{ stock_movements : records
```