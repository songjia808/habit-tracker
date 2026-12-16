"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

const MAX_AVATAR_SIZE = 2 * 1024 * 1024;

export default function ProfileForm() {
  const [userId, setUserId] = useState("");
  const [email, setEmail] = useState("");
  const [nickname, setNickname] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setLoading(false);
      return;
    }

    setUserId(user.id);
    setEmail(user.email ?? "");

    const { data } = await supabase
      .from("profiles")
      .select("nickname, avatar_url")
      .eq("id", user.id)
      .maybeSingle();

    if (data) {
      setNickname(data.nickname ?? "");
      if (data.avatar_url) {
        const { data: signed } = await supabase.storage
          .from("avatar")
          .createSignedUrl(data.avatar_url, 60 * 60 * 24 * 7);
        setAvatarUrl(signed?.signedUrl ?? "");
      }
    } else {
      const fallback = (user.email ?? "user").split("@")[0].slice(0, 20) || "用户";
      setNickname(fallback);
      await supabase.from("profiles").insert({ id: user.id, nickname: fallback });
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSaveNickname(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    const trimmed = nickname.trim();
    if (trimmed.length < 1 || trimmed.length > 20) {
      setError("昵称需要 1 至 20 个字");
      return;
    }

    setSaving(true);
    const supabase = createClient();
    const { error: updateError } = await supabase
      .from("profiles")
      .update({ nickname: trimmed, updated_at: new Date().toISOString() })
      .eq("id", userId);
    setSaving(false);

    if (updateError) {
      setError("保存失败，请稍后重试");
      return;
    }
    setNickname(trimmed);
    setMessage("已保存");
  }

  async function handleAvatarChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !userId) return;

    setError("");
    setMessage("");

    if (file.size >= MAX_AVATAR_SIZE) {
      setError("头像需小于 2MB");
      return;
    }

    setUploading(true);
    const supabase = createClient();
    const extension = (file.name.split(".").pop() ?? "png").toLowerCase();
    const path = `${userId}/avatar.${extension}`;

    const { error: uploadError } = await supabase.storage
      .from("avatar")
      .upload(path, file, { upsert: true, contentType: file.type });

    if (uploadError) {
      setUploading(false);
      setError("头像上传失败，请稍后重试");
      return;
    }

    const { error: profileError } = await supabase
      .from("profiles")
      .update({ avatar_url: path, updated_at: new Date().toISOString() })
      .eq("id", userId);

    setUploading(false);

    if (profileError) {
      setError("头像上传失败，请稍后重试");
      return;
    }

    const { data: signed } = await supabase.storage
      .from("avatar")
      .createSignedUrl(path, 60 * 60 * 24 * 7);

    setAvatarUrl(signed?.signedUrl ?? "");
    setMessage("头像已更新");
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-neutral-200 bg-white p-6 text-sm text-neutral-500">
        加载中…
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
      <div className="flex items-center gap-4">
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={avatarUrl}
            alt="头像"
            className="h-16 w-16 rounded-full border border-neutral-200 object-cover"
          />
        ) : (
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-light text-sm text-brand-dark">
            无头像
          </div>
        )}
        <div>
          <label className="inline-block cursor-pointer rounded-xl border border-neutral-300 px-3 py-1.5 text-sm text-neutral-700">
            {uploading ? "上传中…" : "上传头像"}
            <input
              type="file"
              accept="image/*"
              onChange={handleAvatarChange}
              className="hidden"
            />
          </label>
          <p className="mt-1 text-xs text-neutral-500">头像需小于 2MB</p>
        </div>
      </div>

      <p className="mt-4 text-xs text-neutral-500">登录邮箱：{email}</p>

      <form onSubmit={handleSaveNickname} className="mt-4 flex flex-col gap-3">
        <label className="text-sm text-neutral-700" htmlFor="nickname">
          昵称
        </label>
        <input
          id="nickname"
          value={nickname}
          onChange={(event) => setNickname(event.target.value)}
          className="rounded-xl border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-brand"
        />
        <button
          type="submit"
          disabled={saving}
          className="w-fit rounded-xl bg-brand px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-dark disabled:opacity-60"
        >
          保存昵称
        </button>
      </form>

      {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}
      {message ? <p className="mt-3 text-sm text-brand">{message}</p> : null}
    </div>
  );
}
