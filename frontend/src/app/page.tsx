"use client";

import Link from "next/link";
import { FileText, Briefcase, Search, FileOutput, ArrowRight, Sparkles, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const STEPS = [
  {
    num: "1",
    icon: FileText,
    title: "录入经历",
    desc: "将教育、项目、实习、校园活动等经历录入系统，AI 自动打标签",
    href: "/experiences",
    color: "from-blue-500 to-cyan-500",
  },
  {
    num: "2",
    icon: Briefcase,
    title: "输入 JD",
    desc: "粘贴目标岗位的职位描述，AI 自动解析岗位需求",
    href: "/jobs",
    color: "from-violet-500 to-purple-500",
  },
  {
    num: "3",
    icon: Search,
    title: "智能匹配",
    desc: "AI 分析 JD 与经历的匹配度，找出最相关的经历",
    href: "/jobs",
    color: "from-orange-500 to-amber-500",
  },
  {
    num: "4",
    icon: FileOutput,
    title: "生成简历",
    desc: "AI 重写经历贴合 JD，生成岗位定制版简历",
    href: "/resumes",
    color: "from-emerald-500 to-green-500",
  },
];

export default function HomePage() {
  return (
    <main className="flex-1 py-12">
      {/* Hero */}
      <div className="mb-16 text-center">
        <Badge variant="blue" className="mb-4 gap-1 px-3 py-1">
          <Sparkles className="h-3 w-3" /> Powered by DeepSeek AI
        </Badge>
        <h1 className="mb-4 text-4xl font-bold tracking-tight md:text-5xl">
          让 AI 为每个岗位
          <span className="bg-gradient-to-r from-primary to-purple-500 bg-clip-text text-transparent">
            {" "}定制简历
          </span>
        </h1>
        <p className="mx-auto max-w-xl text-muted-foreground">
          只需录入一次完整经历库，之后输入任意 JD，AI 自动匹配经历并重写优化，
          生成高匹配度的定制化简历
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Link href="/experiences">
            <Button size="lg" className="gap-2">
              <Zap className="h-4 w-4" /> 开始使用
            </Button>
          </Link>
          <Link href="/jobs">
            <Button variant="outline" size="lg">
              直接输入 JD <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>

      {/* Steps */}
      <div className="mx-auto grid max-w-4xl grid-cols-1 gap-4 md:grid-cols-2">
        {STEPS.map((step) => (
          <Link key={step.num} href={step.href} className="group">
            <Card className="h-full transition-all hover:shadow-md hover:border-primary/30">
              <CardContent className="flex items-start gap-4 p-6">
                <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${step.color} text-white shadow-sm`}>
                  <step.icon className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-semibold text-muted-foreground">STEP {step.num}</span>
                  </div>
                  <h3 className="mb-1 font-semibold group-hover:text-primary transition-colors">
                    {step.title}
                  </h3>
                  <p className="text-sm text-muted-foreground">{step.desc}</p>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </main>
  );
}
