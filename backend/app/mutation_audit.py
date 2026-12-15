"""Capture business writes on authenticated routes without a domain audit."""

from sqlalchemy import event

from .models import Audit, AuthSession, Idempotency


def track_changes(db, user, request):
    branch, actor = user.branch_id, user.id
    route = request.scope["route"].name
    verb = {"DELETE": "delete", "PATCH": "update", "PUT": "update", "POST": "create"}[
        request.method
    ]
    changes = set()
    explicit = set()

    @event.listens_for(db, "after_flush")
    def record(session, ctx):
        for group, operation in [
            (session.new, "create"),
            (session.dirty, "update"),
            (session.deleted, "delete"),
        ]:
            for obj in group:
                if isinstance(obj, Audit):
                    explicit.add(obj.branch_id)
                elif not isinstance(obj, (AuthSession, Idempotency)):
                    if operation == "update" and not session.is_modified(obj):
                        continue
                    bid = getattr(obj, "branch_id", branch)
                    if bid == branch:
                        changes.add(
                            (operation, str(getattr(obj, "id", None) or branch)[:36])
                        )

    @event.listens_for(db, "do_orm_execute")
    def bulk(state):
        if state.is_delete or state.is_update or state.is_insert:
            changes.add((verb, branch))

    @event.listens_for(db, "after_rollback")
    def discard(session):
        changes.clear()
        explicit.clear()

    @event.listens_for(db, "before_commit")
    def complete(session):
        if session.in_nested_transaction():
            return
        session.flush()
        if branch not in explicit:
            for operation, resource in changes:
                session.add(
                    Audit(
                        branch_id=branch,
                        actor_id=actor,
                        action=f"{route}.{operation}"[:80],
                        resource_id=resource,
                    )
                )
        changes.clear()
        explicit.clear()
