"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import {
  ArrowRight,
  BriefcaseBusiness,
  CheckCircle2,
  Eye,
  EyeOff,
  MessageCircle,
} from "lucide-react";
import { whatsapp } from "@/lib/catalog";
import "./dealer-entry.css";

type Application = {
  email: string;
  password: string;
  contact: string;
  phone: string;
  registration: string;
  company: string;
};
type Props = {
  tr: (en: string, ms: string, zh: string) => string;
  login: (email: string, password: string) => Promise<void>;
  register: (fields: Application) => Promise<void>;
};
type Mode = "login" | "register" | "sent";

export default function DealerEntry({ tr, login, register }: Props) {
  const id = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const [mode, setMode] = useState<Mode>("login");
  const [savedEmail, setSavedEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{
    field?: string;
    message: string;
  } | null>(null);
  const joining = mode === "register";
  const sent = mode === "sent";
  const back = tr("Back to login", "Kembali ke log masuk", "返回登录");
  const apply = tr(
    "Register as a dealer",
    "Daftar sebagai pengedar",
    "注册成为经销商",
  );
  const title = sent
    ? tr("Application submitted", "Permohonan dihantar", "申请已提交")
    : joining
      ? apply
      : tr("Dealer login", "Log masuk pengedar", "经销商登录");
  const passwordHint = tr(
    "12–128 characters",
    "12–128 aksara",
    "12 至 128 个字符",
  );

  function switchTo(next: Mode) {
    setError(null);
    setMode(next);
    requestAnimationFrame(() => heading.current?.focus());
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const read = (name: string) => String(data.get(name) ?? "").trim();
    const email = read("email").toLowerCase();
    const password = String(data.get("password") ?? "");
    const fields = {
      email,
      password,
      company: read("company"),
      contact: read("contact"),
      registration: read("registration"),
      phone: read("phone"),
    };
    function invalid(field: string, message: string) {
      setError({ field, message });
      const input = form.elements.namedItem(field);
      if (input instanceof HTMLInputElement) input.focus();
    }
    if (joining) {
      for (const field of ["company", "registration", "contact"] as const) {
        const max = field === "registration" ? 64 : 140;
        if (fields[field].length < 2 || fields[field].length > max)
          return invalid(
            field,
            tr(
              `Use 2–${max} characters.`,
              `Gunakan 2–${max} aksara.`,
              `请输入 2 至 ${max} 个字符。`,
            ),
          );
      }
      const digits = fields.phone.replace(/\D/g, "").length;
      if (
        !/^\+?[0-9 ()-]+$/.test(fields.phone) ||
        fields.phone.length > 25 ||
        digits < 7 ||
        digits > 15
      )
        return invalid(
          "phone",
          tr(
            "Enter a phone number with 7–15 digits, e.g. +60 12 345 6789.",
            "Masukkan nombor telefon dengan 7–15 digit, cth. +60 12 345 6789.",
            "请输入 7 至 15 位电话号码，例如 +60 12 345 6789。",
          ),
        );
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254)
      return invalid(
        "email",
        tr(
          "Enter a valid email address.",
          "Masukkan alamat e-mel yang sah.",
          "请输入有效的电子邮箱地址。",
        ),
      );
    if (!password.trim() || password.length < 12 || password.length > 128)
      return invalid("password", passwordHint);
    if (joining && password !== data.get("confirm"))
      return invalid(
        "confirm",
        tr(
          "Passwords do not match.",
          "Kata laluan tidak sepadan.",
          "两次输入的密码不一致。",
        ),
      );
    setError(null);
    setBusy(true);
    try {
      if (joining) {
        await register(fields);
        setSavedEmail(email);
        switchTo("sent");
      } else {
        await login(email, password);
      }
    } catch (cause) {
      setError({
        message:
          cause instanceof Error && cause.message
            ? cause.message
            : tr("Please try again.", "Sila cuba lagi.", "请重试。"),
      });
    } finally {
      setBusy(false);
    }
  }

  function field(
    name: keyof Application | "confirm",
    label: string,
    autoComplete: string,
    maxLength: number,
    type = "text",
  ) {
    const key = id + name;
    const secret = type === "password";
    const hint = name === "password" && joining;
    const issue = error?.field === name;
    const inputProps = {
      id: key,
      name,
      autoComplete,
      maxLength,
      required: true,
      minLength: secret ? 12 : name === "phone" ? 7 : 2,
      defaultValue: name === "email" ? savedEmail : undefined,
      "aria-invalid": issue || undefined,
      "aria-describedby": issue
        ? key + "-error"
        : hint
          ? key + "-hint"
          : undefined,
    };
    return (
      <div className="dealerField">
        <label htmlFor={key}>{label}</label>
        {secret ? (
          <SecretField tr={tr} inputProps={inputProps} />
        ) : (
          <input
            {...inputProps}
            type={type}
            autoCapitalize={type === "email" ? "none" : undefined}
          />
        )}
        {hint && !issue && <small id={key + "-hint"}>{passwordHint}</small>}
        {issue && (
          <small role="alert" id={key + "-error"}>
            {error.message}
          </small>
        )}
      </div>
    );
  }

  return (
    <div className="dealerAuth" data-mode={mode}>
      <div className="dealerAuthHeading">
        <span className="tradeMark">
          {sent ? <CheckCircle2 /> : <BriefcaseBusiness />}
        </span>
        <h2 ref={heading} tabIndex={-1} id={id + "title"}>
          {title}
        </h2>
      </div>
      {sent ? (
        <>
          <p role="status">
            {tr(
              "Our team will review your company details. Sign in to check your application status. Dealer pricing is available after approval.",
              "Pasukan kami akan menyemak butiran syarikat anda. Log masuk untuk menyemak status permohonan. Harga pengedar tersedia selepas kelulusan.",
              "我们将审核您的公司资料。登录后可查看申请进度，审核通过后即可查看经销价。",
            )}
          </p>
          <button
            type="button"
            className="btn tradeLogin"
            onClick={() => switchTo("login")}
          >
            {back}
            <ArrowRight />
          </button>
        </>
      ) : (
        <>
          <p>
            {joining
              ? tr(
                  "Submit your company details for review. Once approved, you can view and download dealer prices.",
                  "Hantar maklumat syarikat untuk semakan. Selepas diluluskan, anda boleh melihat dan memuat turun harga pengedar.",
                  "请提交公司资料以供审核。审核通过后即可查看和下载经销商价目表。",
                )
              : tr(
                  "Sign in to check your application. Only approved dealers can view and download prices.",
                  "Log masuk dengan e-mel berdaftar untuk menyemak permohonan atau melihat harga pengedar selepas kelulusan.",
                  "使用注册邮箱登录，查看申请进度或在审核通过后获取经销价。",
                )}
          </p>
          <form
            method="post"
            key={mode}
            aria-labelledby={id + "title"}
            aria-busy={busy}
            onSubmit={submit}
            onInput={() => error && setError(null)}
          >
            <fieldset disabled={busy}>
              {joining && (
                <>
                  <div className="dealerAuthPair">
                    {field(
                      "company",
                      tr("Company name", "Nama syarikat", "公司名称"),
                      "organization",
                      140,
                    )}
                    {field(
                      "registration",
                      tr(
                        "SSM registration number",
                        "Nombor pendaftaran SSM",
                        "SSM 注册号",
                      ),
                      "off",
                      64,
                    )}
                  </div>
                  <div className="dealerAuthPair">
                    {field(
                      "contact",
                      tr("Contact name", "Nama wakil", "联系人姓名"),
                      "name",
                      140,
                    )}
                    {field(
                      "phone",
                      tr("Phone number", "Nombor telefon", "电话号码"),
                      "tel",
                      25,
                      "tel",
                    )}
                  </div>
                </>
              )}
              {field(
                "email",
                tr("Email address", "Alamat e-mel", "电子邮箱"),
                "username",
                254,
                "email",
              )}
              <div className={joining ? "dealerAuthPair" : undefined}>
                {field(
                  "password",
                  tr("Password", "Kata laluan", "密码"),
                  joining ? "new-password" : "current-password",
                  128,
                  "password",
                )}
                {joining &&
                  field(
                    "confirm",
                    tr("Confirm password", "Sahkan kata laluan", "确认密码"),
                    "new-password",
                    128,
                    "password",
                  )}
              </div>
              {error && !error.field && (
                <small role="alert">{error.message}</small>
              )}
              <button type="submit" className="btn tradeLogin">
                {busy
                  ? joining
                    ? tr("Submitting…", "Menghantar…", "正在提交…")
                    : tr("Signing in…", "Sedang log masuk…", "正在登录…")
                  : joining
                    ? tr("Submit application", "Hantar permohonan", "提交申请")
                    : tr("Sign in", "Log masuk", "登录")}
                <ArrowRight />
              </button>
            </fieldset>
          </form>
          <div className="dealerAuthSwitch">
            {joining
              ? tr("Already registered?", "Sudah berdaftar?", "已有账户？")
              : tr("New to GITZ?", "Baru di GITZ?", "首次申请？")}
            <button
              className="tradeLink"
              type="button"
              disabled={busy}
              onClick={() => switchTo(joining ? "login" : "register")}
            >
              {joining ? back : apply}
            </button>
          </div>
        </>
      )}
      <a
        className="tradeLink dealerAuthHelp"
        target="_blank"
        rel="noreferrer"
        href={whatsapp(
          tr(
            "Hello GITZ.my, I need help with dealer access.",
            "Hai GITZ.my, saya perlukan bantuan dengan akses pengedar.",
            "您好，我需要 GITZ.my 经销商账户方面的帮助。",
          ),
        )}
      >
        <MessageCircle />
        {tr(
          "Dealer support on WhatsApp",
          "Sokongan pengedar di WhatsApp",
          "通过 WhatsApp 联系经销商支持",
        )}
      </a>
    </div>
  );
}

function SecretField({
  tr,
  inputProps,
}: {
  tr: Props["tr"];
  inputProps: React.InputHTMLAttributes<HTMLInputElement>;
}) {
  const [shown, setShown] = useState(false);
  const label = shown
    ? tr("Hide password", "Sembunyikan kata laluan", "隐藏密码")
    : tr("Show password", "Tunjukkan kata laluan", "显示密码");
  return (
    <div className="dealerSecret">
      <input
        {...inputProps}
        type={shown ? "text" : "password"}
        autoCapitalize="none"
        spellCheck={false}
      />
      <button
        type="button"
        aria-label={label}
        aria-controls={inputProps.id}
        title={label}
        onClick={() => setShown((v) => !v)}
      >
        {shown ? <EyeOff /> : <Eye />}
      </button>
    </div>
  );
}
