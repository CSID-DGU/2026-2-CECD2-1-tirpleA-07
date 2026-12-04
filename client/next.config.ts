import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  // https 페이지에서 http API 서버를 직접 부르면 혼합 콘텐츠로 막히므로, 같은 출처의 /api/*를 API 서버로 넘김.
  // 서버 주소는 브라우저 JS와 저장소에 남지 않도록 서버 전용 환경변수(API_PROXY_TARGET, 예: http://host:8080)로 받음.
  // rewrites는 빌드 때 routes-manifest에 고정되므로 이 값은 next build 시점에 있어야 함 (next start 때만 주면 프록시가 생기지 않음)
  async rewrites() {
    const target = process.env.API_PROXY_TARGET?.replace(/\/+$/, "");
    if (!target) return [];
    return [
      {
        source: "/api/:path*",
        destination: `${target}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
