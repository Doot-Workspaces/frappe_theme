import frappe


def get_context(context):
	frappe.flags.ignore_permissions = True

	# Fetch theme settings safely
	theme = frappe._dict()
	try:
		theme = frappe.get_doc("My Theme", "My Theme").as_dict()
	except Exception:
		pass

	# ── CSRF token ────────────────────────────────────────────────────────────
	context.csrf_token = frappe.session.csrf_token

	# ── LEFT PANEL ───────────────────────────────────────────────────────────
	context.left_panel_bg_color = theme.get("login_left_panel_bg_color") or "#0b2265"
	context.left_panel_bg_image = theme.get("login_left_panel_bg_image") or ""
	context.left_logo = theme.get("login_left_logo") or theme.get("custom_logo") or ""

	# ── RIGHT PANEL ──────────────────────────────────────────────────────────
	context.right_logo = theme.get("login_right_logo") or theme.get("custom_logo") or ""

	# ── COPY (portal name, subtitle, features) ───────────────────────────────
	context.portal_name = theme.get("login_page_title") or "Portal"
	context.portal_subtitle = theme.get("login_portal_subtitle") or ""
	context.login_page_title = context.portal_name + " — Login"

	features = []
	for i in range(1, 5):
		feat = theme.get(f"login_feature_{i}")
		if feat:
			features.append(feat)
	context.features = features

	# ── BUTTON COLOUR ────────────────────────────────────────────────────────
	context.login_button_bg_color = theme.get("login_button_background_color") or ""

	# ── SOCIAL LOGIN ─────────────────────────────────────────────────────────
	try:
		from frappe.utils.oauth import get_oauth_keys
		providers = frappe.get_all(
			"Social Login Key",
			filters={"enable_social_login": 1},
			fields=["name", "client_id", "base_url", "icon", "provider_name"],
		)
		social = []
		for p in providers:
			auth_url = (
				f"/api/method/frappe.integrations.oauth2_logins.login_via_{p.name.lower().replace(' ', '_')}"
			)
			social.append({"name": p.provider_name or p.name, "icon": p.icon, "auth_url": auth_url})
		context.social_login_providers = social
	except Exception:
		context.social_login_providers = []

	context.no_header = 1
	context.no_sidebar = 1
	context.no_footer = 1
