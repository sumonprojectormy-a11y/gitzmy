"use client";

import { useId, useState, type FormEvent } from "react";
import { Eye, EyeOff, LogOut, UserRound } from "lucide-react";
import "./store-account.css";

type Props = {
  account: { email?: string; name?: string };
  tr: (en: string, ms: string, zh: string) => string;
};

export default function StoreAccount({ account, tr }: Props) {
  const [joining, join] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, fail] = useState("");
  const [shown, reveal] = useState(false);
  const uid = useId();
  const login = tr("Sign in", "Log masuk", "登录");
  const register = tr("Create account", "Daftar akaun", "创建账户");
  const logout = tr("Sign out", "Log keluar", "退出登录");
  const passwordHelp = tr(
    "Use 12–128 characters.",
    "Gunakan 12–128 aksara.",
    "请输入 12 至 128 个字符。",
  );
  const unavailable = tr(
    "Unable to reach the account service. Please try again.",
    "Tidak dapat menghubungi perkhidmatan akaun. Sila cuba lagi.",
    "暂时无法连接账户服务，请重试。",
  );
  const toggle = shown
    ? tr("Hide password", "Sembunyikan kata laluan", "隐藏密码")
    : tr("Show password", "Tunjukkan kata laluan", "显示密码");
  const action = account.email ? "logout" : joining ? "register" : "login";
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const data = new FormData(e.currentTarget);
    const email = String(data.get("email") ?? "")
      .trim()
      .toLowerCase();
    const password = String(data.get("password") ?? "");
    const name = String(data.get("name") ?? "").trim();
    if (action === "register" && (name.length < 2 || name.length > 140))
      return fail(
        tr(
          "Enter your full name (2–140 characters).",
          "Masukkan nama penuh (2–140 aksara).",
          "请输入您的姓名（2 至 140 个字符）。",
        ),
      );
    if (action !== "logout" && (password.length < 12 || password.length > 128))
      return fail(passwordHelp);
    if (action === "register" && password !== data.get("confirm"))
      return fail(
        tr(
          "Passwords do not match.",
          "Kata laluan tidak sepadan.",
          "两次输入的密码不一致。",
        ),
      );
    setBusy(true);
    fail("");
    try {
      const response = await fetch("/api/account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          action === "logout"
            ? { action }
            : action === "register"
              ? { action, email, password, name }
              : { action, email, password },
        ),
      });
      const result = await response.json();
      if (!response.ok || result.ok !== true) {
        fail(
          response.status === 429
            ? tr(
                "Too many attempts. Please try again later.",
                "Terlalu banyak percubaan. Sila cuba sebentar lagi.",
                "尝试次数过多，请稍后重试。",
              )
            : response.status === 401
              ? tr(
                  "Check your email address and password.",
                  "Semak alamat e-mel dan kata laluan anda.",
                  "请检查邮箱地址和密码。",
                )
              : response.status === 409
                ? tr(
                    "This email is already registered. Please sign in.",
                    "E-mel ini sudah didaftarkan. Sila log masuk.",
                    "此邮箱已注册，请登录。",
                  )
                : response.status === 400
                  ? tr(
                      "Check your details and try again.",
                      "Semak butiran anda dan cuba lagi.",
                      "请检查资料后重试。",
                    )
                  : unavailable,
        );
        setBusy(false);
        return;
      }
      try {
        localStorage.setItem("gitz.account-change", String(Date.now()));
        if (action !== "logout")
          sessionStorage.setItem("gitz.show-account", "1");
      } catch {
        /* Reload even when site storage is restricted. */
      }
      location.reload();
    } catch {
      fail(unavailable);
      setBusy(false);
    }
  }

  return (
    <form
      className="storeAccount"
      onSubmit={submit}
      method="post"
      aria-busy={busy}
      onInput={() => error && fail("")}
    >
      {account.email ? (
        <div className="accountIdentity">
          <UserRound />
          <div>
            <strong>{account.name}</strong>
            <small>{account.email}</small>
          </div>
          <button type="submit" disabled={busy}>
            <LogOut />
            {logout}
          </button>
        </div>
      ) : (
        <>
          <div className="accountChoice">
            {[login, register].map((label, index) => (
              <button
                key={label}
                type="button"
                disabled={busy}
                aria-pressed={joining === !!index}
                onClick={() => {
                  if (joining === !!index) return;
                  join(!!index);
                  reveal(false);
                  fail("");
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <fieldset disabled={busy}>
            {joining && (
              <label>
                {tr("Full name", "Nama penuh", "姓名")}
                <input
                  name="name"
                  autoComplete="name"
                  required
                  minLength={2}
                  maxLength={140}
                />
              </label>
            )}
            <label>
              {tr("Email address", "Alamat e-mel", "电子邮箱")}
              <input
                name="email"
                type="email"
                autoComplete="username"
                autoCapitalize="none"
                required
                maxLength={254}
              />
            </label>
            <div className="accountSecret" key={action}>
              <label htmlFor={uid + "password"}>
                {tr("Password", "Kata laluan", "密码")}
              </label>
              <div>
                <input
                  id={uid + "password"}
                  name="password"
                  type={shown ? "text" : "password"}
                  required
                  minLength={12}
                  maxLength={128}
                  autoComplete={joining ? "new-password" : "current-password"}
                  autoCapitalize="none"
                  spellCheck={false}
                  aria-describedby={joining ? uid + "hint" : undefined}
                />
                <button
                  type="button"
                  aria-label={toggle}
                  title={toggle}
                  onClick={() => reveal(!shown)}
                >
                  {shown ? <EyeOff /> : <Eye />}
                </button>
              </div>
              {joining && <small id={uid + "hint"}>{passwordHelp}</small>}
            </div>
            {joining && (
              <label>
                {tr("Confirm password", "Sahkan kata laluan", "确认密码")}
                <input
                  type={shown ? "text" : "password"}
                  name="confirm"
                  autoComplete="new-password"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  minLength={12}
                  maxLength={128}
                />
              </label>
            )}
            <button className="btn" type="submit">
              {busy
                ? tr("Please wait…", "Sila tunggu…", "请稍候…")
                : joining
                  ? register
                  : login}
            </button>
          </fieldset>
        </>
      )}
      {error && <div role="alert">{error}</div>}
    </form>
  );
}
