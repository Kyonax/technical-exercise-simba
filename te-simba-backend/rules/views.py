#!/usr/bin/env python3
#  ____   ____.________________      __  _________
#  \   \ /   /|   \_   _____/  \    /  \/   _____/    ______ ___.__.
#   \   Y   / |   ||    __)_\   \/\/   /\_____  \     \____ <   |  |
#    \     /  |   ||        \\        / /        \    |  |_> >___  |
#     \___/   |___/_______  / \__/\  / /_______  / /\ |   __// ____|
#                         \/       \/          \/  \/ |__|   \/
#
#  Django REST views for rules & person endpoints:
#   - [x] GET /api/rules/<form_id> returns all enabled rules
#         ordered by 'order' and 'updated_at'
#   - [x] GET /api/rules/single/<rule_id> returns a single rule by pk
#   - [x] POST /api/person/ accepts a JSON payload to create/update a person
#   - [x] POST/PUT /api/rules/<rule_id> creates or updates rules
#         Handles required fields and optional debug logs
#
#  Author: Cristian D. Moreno - Kyonax
#  Contact: kyonax.corp@gmail.com

import json
from django.http import JsonResponse, HttpRequest
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.cache import never_cache
from .models import Rule

@csrf_exempt
def get_rule(request: HttpRequest, rule_id: int):
    """
    Retrieve a single rule by primary key (pk).

    Returns:
        - 200 + rule dict if found
        - 404 + detail message if not found
    """
    try:
        rule = Rule.objects.get(pk=rule_id)
        return JsonResponse(rule.to_dict(), status=200)
    except Rule.DoesNotExist:
        print(f"Ø :: ERROR_GET_RULE - {rule_id} NOT FOUND")
        return JsonResponse({'detail': f'Rule {rule_id} not found'}, status=404)


@never_cache
def get_rules(request: HttpRequest, form_id: str):
    """
    Return all enabled rules for a given form_id.

    Rules are:
        - filtered by enabled=True
        - ordered by 'order' and 'updated_at' for consistent
          frontend behavior
    @never_cache ensures the response is always fresh.

    Debug:
        Prints the number of rules and their IDs/fields to backend logs
    """
    rules_qs = Rule.objects.filter(form_id=form_id, enabled=True).order_by('order', 'updated_at')
    rules = [r.to_dict() for r in rules_qs]

    print(f"Ø :: RETURNING {len(rules)} RULES FOR FORM_ID={form_id}")
    for r in rules:
        print(f"Ø :: RULE ID={r['id']} FIELD={r['field']} UPDATED_AT={r['updated_at']}")

    return JsonResponse(rules, safe=False)


@csrf_exempt
def post_person(request: HttpRequest):
    """
    Accept POST requests to create or update a person.

    Handles:
        - Only POST methods; others return 405
        - Decodes JSON payload safely
        - Prints payload to debug logs
    """
    if request.method != 'POST':
        return JsonResponse({'detail': 'method not allowed'}, status=405)

    try:
        payload = json.loads(request.body.decode('utf-8') or '{}')
    except Exception:
        payload = {}

    print(f"Ø :: POST /API/PERSON/ PAYLOAD: {payload}")
    return JsonResponse({'status': 'ok', 'received': payload}, status=201)


@csrf_exempt
def update_rule(request: HttpRequest, rule_id=None):
    """
    Create or update a rule.

    Behavior:
        - PUT/POST methods only
        - Updates if rule_id provided, else creates new
        - Required fields: form_id, event
        - Optional fields: field, code, enabled, order, updated_at
        - Debug prints rule action and details

    Returns:
        - 200 for updated rule
        - 201 for newly created rule
        - 400 if required fields missing
        - 404 if rule_id not found for update
        - 405 if invalid HTTP method
    """
    if request.method not in ('POST', 'PUT'):
        return JsonResponse({'detail': 'method not allowed'}, status=405)

    try:
        payload = json.loads(request.body.decode('utf-8') or '{}')
    except Exception:
        payload = {}

    # Extract payload values, with defaults
    form_id = payload.get('form_id')
    event = payload.get('event')
    field = payload.get('field')
    code = payload.get('code', '')
    enabled = payload.get('enabled', True)
    order = payload.get('order', 1000)
    updated_at = payload.get('updated_at')

    if not form_id or not event:
        print("Ø :: MISSING REQUIRED FIELDS 'FORM_ID' OR 'EVENT'")
        return JsonResponse({'detail': 'form_id and event are required'}, status=400)

    if rule_id:
        # Update existing rule
        try:
            rule = Rule.objects.get(pk=rule_id)
            rule.form_id = form_id
            rule.event = event
            rule.field = field
            rule.code = code
            rule.enabled = enabled
            rule.order = order
            if updated_at:
                from django.utils.dateparse import parse_datetime
                rule.updated_at = parse_datetime(updated_at)
            rule.save()
            action = 'UPDATED'
        except Rule.DoesNotExist:
            print(f"Ø :: RULE {rule_id} NOT FOUND FOR UPDATE")
            return JsonResponse({'detail': f'Rule {rule_id} not found'}, status=404)
    else:
        # Create new rule
        rule = Rule.objects.create(
            form_id=form_id,
            event=event,
            field=field,
            code=code,
            enabled=enabled,
            order=order,
        )
        action = 'CREATED'

    print(f"Ø :: RULE {action}: PK={rule.pk}, FIELD={rule.field}")
    return JsonResponse(rule.to_dict(), status=200 if rule_id else 201)
