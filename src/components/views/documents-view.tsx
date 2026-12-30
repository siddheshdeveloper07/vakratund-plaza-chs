"use client";

import React, { useState } from "react";
import { CalendarDays, FileText, Megaphone, Pin, Plus } from "lucide-react";
import { useAppState } from "@/components/providers/app-state-provider";
import { formatDate } from "@/lib/format";
import { Badge, Button, Input, Label, Select, Textarea } from "@/components/ui/primitives";
import type { NoticeRecord } from "@/lib/types";

export function DocumentsView() {
  const { documents, notices, meetings, addNotice, lang, t } = useAppState();
  const [showComposer, setShowComposer] = useState(false);
  const [titleMr, setTitleMr] = useState("");
  const [bodyMr, setBodyMr] = useState("");
  const [priority, setPriority] = useState<NoticeRecord["priority"]>("NORMAL");

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleMr.trim() || !bodyMr.trim()) return;
    addNotice({
      title_mr: titleMr.trim(),
      title_en: titleMr.trim(),
      body_mr: bodyMr.trim(),
      body_en: bodyMr.trim(),
      priority,
      published_at: new Date().toISOString().slice(0, 10),
      is_pinned: priority === "URGENT",
    });
    setShowComposer(false);
    setTitleMr("");
    setBodyMr("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight">{t.nav.docs}</h1>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            {lang === "mr"
              ? "AGM इतिवृत्त, ऑडिट अहवाल, सूचना फलक व बैठक ठराव संग्रह (Supabase Storage तयार)"
              : "AGM minutes, audit reports, notice board composer & meeting resolution log"}
          </p>
        </div>
        <Button variant="primary" size="md" className="h-10 sm:h-9 w-full sm:w-auto justify-center" onClick={() => setShowComposer((v) => !v)}>
          <Plus className="h-4 w-4" />
          {lang === "mr" ? "नवीन सूचना तयार करा" : "Compose Notice"}
        </Button>
      </div>

      {showComposer && (
        <form onSubmit={handlePublish} className="surface-card p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2 space-y-1">
              <Label>{lang === "mr" ? "सूचना शीर्षक" : "Notice Title"}</Label>
              <Input
                value={titleMr}
                onChange={(e) => setTitleMr(e.target.value)}
                placeholder={lang === "mr" ? "उदा. पाण्याच्या टाकीची स्वच्छता सूचना" : "e.g., Overhead Tank Cleaning Schedule"}
                required
              />
            </div>
            <div className="space-y-1">
              <Label>{lang === "mr" ? "प्राधान्य" : "Priority"}</Label>
              <Select
                value={priority}
                onChange={(e) => setPriority(e.target.value as NoticeRecord["priority"])}
              >
                <option value="NORMAL">Normal</option>
                <option value="IMPORTANT">Important</option>
                <option value="URGENT">Urgent (Pinned)</option>
              </Select>
            </div>
          </div>
          <div className="space-y-1">
            <Label>{lang === "mr" ? "सूचना मजकूर" : "Message Body"}</Label>
            <Textarea
              value={bodyMr}
              onChange={(e) => setBodyMr(e.target.value)}
              placeholder={lang === "mr" ? "सर्व सदस्यांसाठी तपशीलवार सूचना लिहा..." : "Write notice content..."}
              required
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => setShowComposer(false)}>Cancel</Button>
            <Button type="submit" variant="primary" size="sm">Publish Notice</Button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Notice Board */}
        <div className="lg:col-span-7 space-y-3">
          <h2 className="text-sm font-semibold flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-[var(--brand-primary)]" />
            {lang === "mr" ? "संस्था सूचना फलक" : "Society Notice Board"}
          </h2>
          {notices.map((n) => (
            <div key={n.id} className="surface-card p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {n.is_pinned && <Pin className="h-3.5 w-3.5 text-[var(--status-overdue)]" />}
                  <Badge
                    tone={
                      n.priority === "URGENT"
                        ? "overdue"
                        : n.priority === "IMPORTANT"
                        ? "partial"
                        : "neutral"
                    }
                  >
                    {n.priority}
                  </Badge>
                </div>
                <span className="text-[11px] text-[var(--text-muted)]">
                  {formatDate(n.published_at, lang)}
                </span>
              </div>
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                {lang === "mr" ? n.title_mr : n.title_en}
              </h3>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {lang === "mr" ? n.body_mr : n.body_en}
              </p>
            </div>
          ))}
        </div>

        {/* Document Vault & Meetings */}
        <div className="lg:col-span-5 space-y-5">
          <div className="surface-card overflow-hidden">
            <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] px-4 py-3">
              <FileText className="h-4 w-4 text-[var(--brand-primary)]" />
              <h2 className="text-sm font-semibold">
                {lang === "mr" ? "दस्तऐवज संग्रह (Document Vault)" : "Document Vault"}
              </h2>
            </div>
            <div className="divide-y divide-[var(--border-subtle)]">
              {documents.map((doc) => (
                <div key={doc.id} className="flex flex-col min-[380px]:flex-row min-[380px]:items-center justify-between gap-2 px-4 py-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold truncate text-[var(--text-primary)]">
                      {lang === "mr" ? doc.title_mr : doc.title_en}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)] font-mono truncate">
                      {doc.file_name} · {doc.file_size_label} · {doc.document_date}
                    </p>
                  </div>
                  <Badge tone="neutral" className="self-start min-[380px]:self-auto shrink-0">{doc.category.replace("_", " ")}</Badge>
                </div>
              ))}
            </div>
          </div>

          <div className="surface-card overflow-hidden">
            <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] px-4 py-3">
              <CalendarDays className="h-4 w-4 text-[var(--brand-primary)]" />
              <h2 className="text-sm font-semibold">
                {lang === "mr" ? "सभा व ठराव नोंद" : "Meetings & Resolutions"}
              </h2>
            </div>
            <div className="divide-y divide-[var(--border-subtle)]">
              {meetings.map((m) => (
                <div key={m.id} className="p-4 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <Badge tone="brand">{m.meeting_type}</Badge>
                    <span className="text-[var(--text-muted)]">{formatDate(m.meeting_date, lang)}</span>
                  </div>
                  <p className="font-bold text-[var(--text-primary)]">
                    {lang === "mr" ? m.title_mr : m.title_en}
                  </p>
                  <p className="text-[var(--text-secondary)] leading-relaxed">
                    {m.resolutions_summary}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {m.venue} · Attendance: {m.attendance_count}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
