"""Verify the seller feature extension without altering the frozen native contracts."""

VIDEO = "catalogue_productvideo"
FOLLOW = "marketplace_storefollow"
REVIEW = "orders_review"
PROFILE = "organizations_businessprofile"
CASE = "verification_reviewcase"
COLLATION = "utf8mb4_nopad_bin"
CRITERIA = ("on_time_delivery", "price_fairness", "product_quality", "seller_communication")

REQUIRED_MIGRATIONS = {
    ("catalogue", "0004_product_video"),
    ("marketplace", "0003_store_follow"),
    ("orders", "0006_review_criteria"),
    ("organizations", "0003_seller_registration"),
    ("verification", "0002_seller_checklist"),
}

STRUCTURE = {
    "tables": [[table, "InnoDB", COLLATION] for table in (VIDEO, FOLLOW)],
    "indexes": [
        [VIDEO, "PRIMARY", 0, 1, "id", None],
        [VIDEO, "catalogue_productvid_product_id_3fe0ea6a_fk_catalogue", 1, 1, "product_id", None],
        [FOLLOW, "PRIMARY", 0, 1, "id", None],
        [FOLLOW, "marketplace_one_store_follow", 0, 1, "buyer_id", None],
        [FOLLOW, "marketplace_one_store_follow", 0, 2, "profile_id", None],
        [FOLLOW, "marketplace_storefol_profile_id_aed14aa5_fk_organizat", 1, 1, "profile_id", None],
    ],
    "checks": [
        [VIDEO, "duration_ms", "`duration_ms` >= 0"],
        [VIDEO, "size", "`size` >= 0"],
        [VIDEO, "catalogue_video_duration", "`duration_ms` >= 1 and `duration_ms` <= 60000"],
        [PROFILE, "registration", "json_valid(`registration`)"],
        [CASE, "checklist_version", "`checklist_version` >= 0"],
        *[[REVIEW, column, f"`{column}` >= 0"] for column in CRITERIA],
        [
            REVIEW, "orders_review_criteria",
            " and ".join(f"`{key}` is null" for key in CRITERIA)
            + " or "
            + " and ".join(
                f"`{key}` >= 1 and `{key}` is not null and `{key}` <= 5" for key in CRITERIA
            ),
        ],
    ],
    "generated": [],
}

COLUMNS = {
    VIDEO: {
        "id": ("char(32)", "NO"), "product_id": ("char(32)", "NO"),
        "storage_alias": ("varchar(32)", "NO"), "key": ("varchar(200)", "NO"),
        "duration_ms": ("int(10) unsigned", "NO"), "size": ("int(10) unsigned", "NO"),
        "created_at": ("datetime(6)", "NO"),
    },
    FOLLOW: {
        "id": ("bigint(20)", "NO"), "buyer_id": ("char(32)", "NO"),
        "profile_id": ("char(32)", "NO"), "created_at": ("datetime(6)", "NO"),
    },
    PROFILE: {"registration": ("longtext", "NO")},
    CASE: {"checklist_version": ("smallint(5) unsigned", "NO")},
    REVIEW: {key: ("smallint(5) unsigned", "YES") for key in CRITERIA},
}

FOREIGN_KEYS = {
    (VIDEO, "product_id", "catalogue_product", "id"),
    (FOLLOW, "buyer_id", "accounts_account", "id"),
    (FOLLOW, "profile_id", "organizations_businessprofile", "id"),
}


def financial_rows(group, rows):
    return [row for row in rows if row not in STRUCTURE[group]]


def verify(cursor):
    from .schema import structural_inventory

    actual = structural_inventory(cursor, include_content=True)
    for group, expected in STRUCTURE.items():
        if any(row not in actual[group] for row in expected):
            raise RuntimeError("Seller feature constraints differ from the additive migration contract.")
    for table, columns in COLUMNS.items():
        cursor.execute(
            "SELECT COLUMN_NAME,COLUMN_TYPE,IS_NULLABLE FROM information_schema.COLUMNS "
            "WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=%s", [table],
        )
        observed = {name: (kind, nullable) for name, kind, nullable in cursor.fetchall()}
        if any(observed.get(name) != definition for name, definition in columns.items()):
            raise RuntimeError("Seller feature columns differ from the additive migration contract.")
        if table in {VIDEO, FOLLOW} and observed != columns:
            raise RuntimeError("Seller feature tables contain unknown columns.")
    cursor.execute(
        "SELECT TABLE_NAME,COLUMN_NAME,REFERENCED_TABLE_NAME,REFERENCED_COLUMN_NAME "
        "FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA=DATABASE() "
        "AND REFERENCED_TABLE_SCHEMA=DATABASE() AND TABLE_NAME IN (%s,%s)", [VIDEO, FOLLOW],
    )
    if set(cursor.fetchall()) != FOREIGN_KEYS:
        raise RuntimeError("Seller feature foreign keys differ from the additive migration contract.")
