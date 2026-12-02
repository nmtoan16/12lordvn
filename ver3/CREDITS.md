# Nguồn nội dung và asset

Biệt đội Dư Quang là vũ trụ hư cấu riêng được tạo cho dự án này. Tên, lời thoại, nhiệm vụ, thiết kế nhân vật và hình ảnh được viết/tạo mới. Chỉ kế thừa ý tưởng gameplay ghép ô theo lượt, phát triển nhân vật, trang bị và AI của dự án hiện có.

Không lấy hình phim, khuôn mặt diễn viên, logo, nhạc, lời thoại hay tên nhân vật Marvel/Avengers. Varkhos đảm nhiệm vai trò phản diện vũ trụ cuối chiến dịch, có hình dạng, nguồn sức mạnh, động cơ và kết thúc riêng.

- `assets/afterglow.png`: minh họa pixel hoạt hình (16/32-bit cartoon pixel art) toàn cảnh thành phố cảng Sao Trầm, vành đai nhật thực của Varkhos và 6 anh hùng Dư Quang.
- `assets/map.png`: bản đồ hành quân chiến dịch Sao Trầm góc nhìn RPG cổ điển (768×768 pixel art) chia 3 hồi từ Bến Cảng đến Thành Khóa Bình Minh.
- `assets/heroes.png`: atlas 3×2 chân dung pixel hoạt hình của 6 anh hùng (1536×1024, mỗi ô vuông 512×512); cắt hiển thị sắc nét bằng CSS `image-rendering: pixelated`.
- `assets/enemies.png`: atlas 3×4 với 12 chân dung pixel hoạt hình của kẻ địch và trùm cuối Varkhos (1152×1536, mỗi ô vuông 384×384); căn thẳng hàng 300% × 400%.
- 7 icon SVG tài nguyên (`pulse`, `flux`, `heart`, `shield`, `cell`, `credit`, `star`): biểu tượng pixel-art 16×16 sắc nét (`shape-rendering="crispEdges"`) sinh từ `scripts/assets.js`.
- `enemy-0.svg` đến `enemy-11.svg`: bộ huy hiệu hologram pixel-art 16×16 phụ trợ; chân dung chính dùng atlas raster.
- Hiệu ứng kỹ năng: dựng trực tiếp trên bộ đệm điểm ảnh HD-2D Canvas (`src/effects.js`) kết hợp âm hiệu tổng hợp bằng Web Audio (mặc định tắt).
- Chữ dùng font hệ thống Segoe UI/Arial, không tải font bên ngoài.

Asset minh họa do AI tạo và căn chỉnh cho dự án; không đưa ra chứng nhận độc quyền hoặc bảo đảm pháp lý về mọi thị trường phát hành.
