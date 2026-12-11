# ---------- ขั้นที่ 1: build ----------
# ใช้ Go เวอร์ชันเดียวกับ go.mod (go 1.27.4)
FROM golang:1.27-alpine AS build

WORKDIR /src

# ดาวน์โหลด library ก่อน copy โค้ด เพื่อให้ Docker cache ชั้นนี้ไว้
# (แก้โค้ดแล้ว build ใหม่ ไม่ต้องดาวน์โหลด library ซ้ำ)
COPY go.mod go.sum ./
RUN go mod download

COPY cmd ./cmd
COPY internal ./internal

# CGO_ENABLED=0: ได้ไฟล์โปรแกรมที่ไม่พึ่ง library ของระบบ รันบน alpine ได้
# -tags timetzdata: ฝังข้อมูลเขตเวลาไว้ในโปรแกรม เพราะ GET /movements ใช้
# time.LoadLocation("Asia/Bangkok") และ image alpine ไม่มีข้อมูลนี้มาให้
RUN CGO_ENABLED=0 go build -tags timetzdata -o /out/api ./cmd/api

# ---------- ขั้นที่ 2: image สำหรับรัน ----------
# copy มาเฉพาะไฟล์โปรแกรม ไม่มี source code และ Go compiler
FROM alpine:3

WORKDIR /app
COPY --from=build /out/api /app/api

EXPOSE 8080
CMD ["/app/api"]
