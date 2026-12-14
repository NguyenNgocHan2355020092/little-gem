import { useCart } from './useCart';
import { useEffect, useState } from 'react';
import { api, formatMoney, readSelection, type User } from './api';
import { Link } from './CommerceApp';
import { statusName, type Status } from './Orders';

export function OrderConfirmation({ user }: { user: User | null }) {
  const id = new URLSearchParams(location.search).get('order');
  const [order, setOrder] = useState<any>();
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!user || !id) return;
    let active = true; setError(''); setOrder(undefined);
    api('/orders/' + encodeURIComponent(id)).then(value => { if (active) setOrder(value); }).catch(error => { if (active) setError(error.message); });
    return () => { active = false; };
  }, [user?.id, id, attempt]);
  if (!user) return <Link to="/login">Đăng nhập để xem đơn hàng</Link>;
  if (!id) return <Link to="/orders">Xem đơn hàng của tôi</Link>;
  if (error) return <div><p role="alert">{error}</p><button onClick={() => setAttempt(value => value + 1)}>Thử lại</button></div>;
  if (!order) return <p role="status">Đang tải xác nhận đơn hàng…</p>;
  return <section className="order-confirmation" data-node-id="2043:880">
    <h1>Cảm ơn {order.recipient}.</h1><p>Đã tiếp nhận đơn hàng {order.number}.</p>
    {order.status && <p>Trạng thái đơn hàng · <strong>{statusName[order.status as Status]}</strong></p>}
    <div className="confirmation-receipt"><div className="confirmation-products">{order.items.map((item: any, index: number) => <div className="summary-product" key={index}>
        {item.image && <img src={item.image} alt={item.name} />}<div><h3>{item.name}</h3><p>{item.material}</p><p>Số lượng: {item.quantity}</p></div><span>{formatMoney(item.total ?? item.price * item.quantity, order.currency)}</span>
      </div>)}</div><hr />
      <p>Giao hàng tiêu chuẩn · {order.region}</p><p>{order.address}, {order.ward}</p><p>Phương thức thanh toán: {order.payments[0]?.method === 'cod' ? 'Thanh toán khi nhận hàng' : order.payments[0]?.method}</p><p>{order.payments[0]?.status === 'succeeded' ? 'Đã thanh toán' : 'Chưa thanh toán — thu tiền khi nhận hàng'}</p><hr />
      <div className="summary-total"><span>Tổng cộng · {order.currency}</span><strong>{formatMoney(order.total, order.currency)}</strong></div>
    </div><Link to={'/orders/' + order.id}>Xem chi tiết đơn hàng</Link><Link to="/">Tiếp tục mua sắm</Link>
  </section>;
}

export function OnlinePayment({ user }: { user: User | null }) {
  const [method, setMethod] = useState(location.pathname.endsWith('/paypal') ? 'paypal' : 'card');
  const [products, setProducts] = useState<any[]>([]);
  const [error, setError] = useState('');
  useEffect(() => { let active = true; api<any[]>('/products').then(value => { if (active) setProducts(value); }).catch(error => { if (active) setError(error.message); }); return () => { active = false; }; }, []);
  const selected = readSelection(user?.id);
  const { items, error: cartError } = useCart(user?.id);
  const lines = items.filter(line => selected.includes(line.productId)).map(line => ({ ...line, product: products.find(product => product.id === line.productId) }));
  return <section className="online-payment" data-node-id="2087:613"><h1>Thanh toán trực tuyến</h1><div className="payment-layout">
    <aside className="order-summary"><h2>Đơn hàng của bạn</h2>{(error || cartError) && <p role="alert">{error || cartError}</p>}<div className="summary-products">{lines.map(line => line.product && <div className="summary-product" key={line.productId}><img src={line.product.cardPic} alt={line.product.name} /><div><h3>{line.product.name}</h3><p>{line.product.material}</p><p>Số lượng: {line.quantity}</p></div><span>{formatMoney(line.product.salePrice * line.quantity)}</span></div>)}</div><p className="summary-note">Tổng tiền và phí giao hàng được xác nhận khi đặt hàng.</p></aside>
    <div><h2>{method === 'card' ? 'Thanh toán bằng thẻ' : 'Thanh toán qua PayPal'}</h2><div className="payment-options">{(['card', 'paypal'] as const).map(value => <label key={value} className={'method-option ' + (method === value ? 'selected' : '')}><img src={'/assets/page3-update/PaymentForm-img' + (value === 'card' ? 'CreditCard' : 'Wallet') + '.svg'} alt="" /><span>{value === 'card' ? 'Thẻ tín dụng' : 'PayPal'}</span><input type="radio" name="online-method" value={value} checked={method === value} onChange={() => setMethod(value)} /></label>)}</div>
      <p className="notice" role="status">Thẻ/PayPal chưa khả dụng. Cửa hàng chưa kết nối cổng thanh toán; vui lòng quay lại đặt hàng và chọn COD.</p>
      {method === 'card' && <fieldset disabled className="payment-fields"><label>Số thẻ<input placeholder="0000 0000 0000 0000" /></label><div className="field-pair"><label>Ngày hết hạn<input placeholder="MM/YY" /></label><label>CVC<input placeholder="123" /></label></div><label>Tên chủ thẻ<input placeholder="Ví dụ: NGUYEN VAN A" /></label></fieldset>}
      <button className="customer-button" disabled><img src="/assets/page3-update/PaymentForm-imgLock.svg" alt="" /> Thanh toán — chưa khả dụng</button><p className="payment-back"><Link to="/checkout">Quay lại đặt hàng</Link></p>
    </div></div></section>;
}
