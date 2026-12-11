
import { Link } from 'react-router'

function NotFoundPage() {
  return (
    <section>
      <h2>ไม่พบหน้าที่ต้องการ</h2>
      <p>
        <Link to="/products">กลับไปหน้าสินค้า</Link>
      </p>
    </section>
  )
}

export default NotFoundPage
