// In-memory REST fixture for UI tests. The SQL suite exercises actual transactions.
export function cartFixture(customerId, initial = []) {
  const carts = new Map([[customerId, initial]]);
  const items = id => carts.get(id) || [];
  function checkout(order) {
    carts.set(order.customerId, items(order.customerId).filter(item =>
      !order.items.some(line => line.productId === item.productId)));
  }
  function handle(route, id, stock = 999) {
    if (!id) return route.fulfill({ status: 401, json: { message: 'Đăng nhập' } });
    const request = route.request();
    const list = items(id);
    if (request.method() !== 'GET') {
      const input = request.postDataJSON();
      if (input.customerId !== id) return route.fulfill({ status: 409, json: { code: 'ACCOUNT_CHANGED' } });
      if (request.url().endsWith('/import')) {
        for (const line of input.items)
          if (!list.some(item => item.productId === line.productId)) list.push(line);
      } else {
        const index = list.findIndex(item => item.productId === input.productId);
        const existing = list[index]?.quantity ?? 0;
        if (request.method() === 'PUT' && existing !== input.expectedQuantity)
          return route.fulfill({ status: 409, json: { code: 'CART_CHANGED', message: 'Giỏ hàng đã thay đổi.' } });
        const quantity = input.quantity + (request.method() === 'POST' ? existing : 0);
        if (quantity > stock) return route.fulfill({ status: 409, json: { message: 'Chỉ còn ' + stock + ' sản phẩm.' } });
        if (quantity === 0) list.splice(index, 1);
        else if (index === -1) list.push({ productId: input.productId, quantity });
        else list[index].quantity = quantity;
      }
      carts.set(id, list);
    }
    return route.fulfill({ json: { customerId: id, items: list } });
  }
  return { items, checkout, handle };
}
