import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
  isQuota: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
    isQuota: false,
  };

  static getDerivedStateFromError(error: Error): State {
    const raw = error?.message || 'Unexpected error';
    const isQuota = raw.toLowerCase().includes('quota exceeded');
    return {
      hasError: true,
      message: raw,
      isQuota,
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('App ErrorBoundary caught:', error, info);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="min-h-dvh bg-[#F6F8F7] dark:bg-[#0D1412] text-[#121C1A] dark:text-[#ECF1EF] flex items-center justify-center p-6">
        <div className="w-full max-w-sm bg-white dark:bg-[#141F1C] border border-[#DCE3E0] dark:border-[#243530] rounded-2xl p-6 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-red-50 dark:bg-red-950/50 text-[#DC2626] flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-base font-bold">
              {this.state.isQuota
                ? 'နေ့စဉ် အသုံးပြုခွင့် ပမာဏပြည့်နေပါသည်'
                : 'အမှားအယွင်းတစ်ခု ဖြစ်ပွားပါသည်'}
            </h1>
            <p className="text-xs text-[#52605D] dark:text-[#9AA8A4] leading-relaxed">
              {this.state.isQuota
                ? 'Cloud Firestore အခမဲ့ အသုံးပြုခွင့်သည် နောက်တစ်နေ့တွင် အလိုအလျောက် ပြန်လည်စတင်ပါမည်။'
                : 'စာမျက်နှာကို ပြန်လည်ဖွင့်၍ ထပ်မံကြိုးစားကြည့်ပါ။'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="w-full min-h-[44px] rounded-xl bg-[#0F5C4D] hover:bg-[#0B463B] text-white text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>ပြန်လည်ဖွင့်မည်</span>
          </button>
        </div>
      </div>
    );
  }
}
