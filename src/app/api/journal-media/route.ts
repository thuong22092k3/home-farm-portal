import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

const aws = promisify(execFile);
const maxBytes = 5 * 1024 * 1024;
const localDirectory = join(tmpdir(), "homefarm-journal-local");
const types = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", bin: "application/octet-stream" };

function isLocalDemo(request: NextRequest) {
  return process.env.NODE_ENV === "development" &&
    /^(127\.0\.0\.1|localhost)(:\d+)?$/.test(request.headers.get("host") ?? "");
}

function objectUri(name: string) {
  return "s3://" + (process.env.HOMEFARM_MEDIA_BUCKET ?? "homefarm-demo") + "/demo/journal/" + name;
}

function s3(args: string[]) {
  return aws("aws", [...args,
    "--profile", process.env.HOMEFARM_MEDIA_PROFILE ?? "homefarm-demo",
    "--region", process.env.HOMEFARM_MEDIA_REGION ?? "ap-southeast-1",
    "--no-cli-pager",
  ], { timeout: 20_000 });
}

function storageError(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  return NextResponse.json({
    message: /session has expired|reauthenticate|ExpiredToken/i.test(message)
      ? "Phiên AWS đã hết hạn. Đăng nhập lại profile AWS rồi thử lại."
      : "Không truy cập được S3. Kiểm tra quyền đọc và ghi tệp của profile AWS.",
  }, { status: 503 });
}

export async function POST(request: NextRequest) {
  if (process.env.HOMEFARM_MEDIA_SHARED_DB === "neon")
    return NextResponse.json({ message: "Chạy make dev DB=memory để thử tải ảnh localhost. Nhật ký Neon cần URL ảnh dùng được trực tuyến." }, { status: 409 });
  if (!isLocalDemo(request) || request.headers.get("origin") !== "http://" + request.headers.get("host")) {
    return new Response(null, { status: 403 });
  }
  const length = Number(request.headers.get("content-length"));
  if (!Number.isSafeInteger(length) || length < 1 || length > maxBytes) {
    return NextResponse.json({ message: "Chọn tệp có dung lượng từ 1 byte đến 5 MB." }, { status: 400 });
  }
  const bytes = Buffer.from(await request.arrayBuffer());
  if (bytes.length !== length) {
    return NextResponse.json({ message: "Tệp tải lên chưa đầy đủ." }, { status: 400 });
  }

  const signature = bytes.subarray(0, 8).toString("hex");
  const extension = signature.startsWith("ffd8ff") ? "jpg"
    : signature === "89504e470d0a1a0a" ? "png"
    : bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP" ? "webp"
    : ["GIF87a", "GIF89a"].includes(bytes.toString("ascii", 0, 6)) ? "gif" : "bin";
  let filename = "tep-dinh-kem";
  try {
    filename = decodeURIComponent(request.headers.get("x-file-name") ?? filename)
      .split(/[\\/]/).pop()?.replace(/[\x00-\x1f\x7f]/g, "").slice(0, 180) || filename;
  } catch {
    // Keep the default name when the header cannot be decoded.
  }
  const encodedName = encodeURIComponent(Buffer.from(filename).toString()).replace(/['()*]/g, (char) => "%" + char.charCodeAt(0).toString(16));
  const disposition = extension === "bin" ? "attachment; filename*=UTF-8''" + encodedName : "inline";
  const name = randomUUID() + "." + extension;
  const url = new URL("/api/journal-media", "http://" + request.headers.get("host"));
  url.searchParams.set("image", name);
  if (extension === "bin") url.searchParams.set("filename", filename);
  if (process.env.HOMEFARM_MEDIA_LOCAL === "true") {
    await mkdir(localDirectory, { recursive: true, mode: 0o700 });
    await writeFile(join(localDirectory, name), bytes, { mode: 0o600, flag: "wx" });
    return NextResponse.json({ url: url.href }, { status: 201 });
  }
  const directory = await mkdtemp(join(tmpdir(), "homefarm-media-"));
  try {
    const file = join(directory, name);
    await writeFile(file, bytes);
    await s3(["s3", "cp", file, objectUri(name), "--content-type", types[extension], "--content-disposition", disposition, "--only-show-errors"]);
    return NextResponse.json({ url: url.href }, { status: 201 });
  } catch (error) {
    return storageError(error);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

export async function GET(request: NextRequest) {
  if (!isLocalDemo(request)) return new Response(null, { status: 403 });
  const name = request.nextUrl.searchParams.get("image") ?? "";
  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(jpg|png|webp|gif|bin)$/.test(name)) {
    return new Response(null, { status: 404 });
  }
  if (process.env.HOMEFARM_MEDIA_LOCAL === "true") {
    try {
      const bytes = await readFile(join(localDirectory, name));
      const extension = name.split(".").pop() as keyof typeof types;
      return new Response(new Uint8Array(bytes), {
        headers: {
          "Content-Type": types[extension],
          "Cache-Control": "no-store",
          ...(extension === "bin" ? { "Content-Disposition": "attachment" } : {}),
        },
      });
    } catch {
      return new Response(null, { status: 404 });
    }
  }
  try {
    const { stdout } = await s3(["s3", "presign", objectUri(name), "--expires-in", "300"]);
    return NextResponse.redirect(stdout.trim(), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return storageError(error);
  }
}
