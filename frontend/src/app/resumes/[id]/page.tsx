"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import ReactMarkdown from "react-markdown";
import { ArrowLeft, Loader2, Download, Eye, Code2, FileText } from "lucide-react";
import type { Resume } from "@/lib/types";
import { resumesApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function ResumeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [resume, setResume] = useState<Resume | null>(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"preview" | "json">("preview");
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    try { const data = await resumesApi.get(id); setResume(data); }
    catch (e: unknown) { setMsg("加载失败: " + (e as Error).message); }
    finally { setLoading(false); }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  if (loading) return (
    <main className="flex-1 py-8 px-6 max-w-5xl mx-auto">
      <div className="flex items-center gap-2 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> 加载中...</div>
    </main>
  );
  if (!resume) return (
    <main className="flex-1 py-8 px-6 max-w-5xl mx-auto"><p className="text-muted-foreground">简历不存在</p></main>
  );

  return (
    <main className="flex-1 py-8 px-6 max-w-5xl mx-auto">
      <Button variant="ghost" onClick={() => router.back()} className="mb-6 gap-2"><ArrowLeft className="h-4 w-4" /> 返回</Button>
      {msg && <div className="mb-6 rounded-lg bg-blue-50 border border-blue-200 p-4 text-sm text-blue-700 animate-fade-in">{msg}</div>}

      <Card className="mb-8">
        <CardContent className="p-8">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">{resume.title || "简历"}</h1>
              <p className="text-sm text-muted-foreground mt-1">
                创建于 {new Date(resume.created_at).toLocaleString("zh-CN")}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant={viewMode === "preview" ? "default" : "outline"} size="sm" onClick={() => setViewMode("preview")} className="gap-1">
                <Eye className="h-3 w-3" /> 预览
              </Button>
              <Button variant={viewMode === "json" ? "default" : "outline"} size="sm" onClick={() => setViewMode("json")} className="gap-1">
                <Code2 className="h-3 w-3" /> JSON
              </Button>
              <span className="w-px h-6 bg-border mx-1" />
              <a href={resumesApi.exportUrl(resume.id, "markdown")}>
                <Button variant="ghost" size="sm" className="gap-1"><Download className="h-3 w-3" /> MD</Button>
              </a>
              <a href={resumesApi.exportUrl(resume.id, "json")}>
                <Button variant="ghost" size="sm" className="gap-1"><Download className="h-3 w-3" /> JSON</Button>
              </a>
              <a href={resumesApi.exportUrl(resume.id, "text")}>
                <Button variant="ghost" size="sm" className="gap-1"><Download className="h-3 w-3" /> TXT</Button>
              </a>
            </div>
          </div>

          {/* 改写对比 */}
          {resume.experiences && resume.experiences.length > 0 && (
            <div className="mb-8">
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <FileText className="h-4 w-4" /> 经历改写对比
              </h2>
              <div className="space-y-4">
                {resume.experiences.map((re) => (
                  <div key={re.id} className="rounded-lg border p-5">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Badge variant="gray" className="mb-2">原始经历</Badge>
                        <p className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">{re.original_text}</p>
                      </div>
                      <div>
                        <Badge variant="green" className="mb-2">AI 改写后</Badge>
                        <p className="text-sm whitespace-pre-wrap leading-relaxed">
                          {re.rewritten_text || <span className="text-muted-foreground italic">改写中...</span>}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 预览 */}
          {viewMode === "preview" && resume.content_markdown && (
            <div className="rounded-xl border bg-muted/20 p-8">
              <div className="prose prose-sm max-w-none">
                <ReactMarkdown>{resume.content_markdown}</ReactMarkdown>
              </div>
            </div>
          )}

          {viewMode === "json" && resume.content_json && (
            <pre className="overflow-auto rounded-xl bg-gray-950 p-6 text-sm text-emerald-400 max-h-[500px] font-mono leading-relaxed">
              {JSON.stringify(resume.content_json, null, 2)}
            </pre>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
