const TOKEN_KEY = 'token';

const loginSection = document.getElementById('login-section');
const loginForm = document.getElementById('login-form');
const loginInput = document.getElementById('login-input');
const passwordInput = document.getElementById('password-input');
const loginError = document.getElementById('login-error');

const shop = document.getElementById('shop');
const userBox = document.getElementById('user-box');
const userName = document.getElementById('user-name');
const logoutBtn = document.getElementById('logout-btn');

const productsContainer = document.getElementById('products');
const statusElement = document.getElementById('status');
const pagination = document.getElementById('pagination');

const prevBtn = pagination.querySelector('button:first-child');
const nextBtn = pagination.querySelector('button:last-child');
const pageInfo = pagination.querySelector('.page-info');

let currentPage = 1;

function getToken(){
  return localStorage.getItem(TOKEN_KEY);
}

function saveToken(token){
  localStorage.setItem(TOKEN_KEY, token);
}

function removeToken(){
  localStorage.removeItem(TOKEN_KEY);
}

function decodeTokenPayload(token){
  const parts = token.split('.');
  if (parts.length !== 3){
    return null;
  }

  let base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4 !== 0){
    base64 = base64 + '=';
  }

  try{
    const json = atob(base64);
    return JSON.parse(json);
  } catch(err){
    return null;
  }
}

function showLoginForm(){
  shop.hidden = true;
  userBox.hidden = true;
  loginSection.hidden = false;
  passwordInput.value = '';
}

function showShop(login){
  loginSection.hidden = true;
  shop.hidden = false;
  userBox.hidden = false;
  userName.textContent = login;
}

function logout(){
  removeToken();
  showLoginForm();
}

function createProductCard(product){
  const article = document.createElement('article');
  article.classList.add('product');
  if (product.is_featured === 1){
    article.classList.add('featured');
  }

  const imageDiv = document.createElement('div');
  imageDiv.classList.add('product-image');

  if (product.is_featured === 1){
    const featuredTag = document.createElement('span');
    featuredTag.classList.add('tag');
    featuredTag.textContent = 'Featured';
    imageDiv.appendChild(featuredTag);
  }

  if (product.sale_price !== null && product.sale_price !== undefined){
    const discountTag = document.createElement('span');
    discountTag.classList.add('tag', 'tag-sale');
    const priceNum = parseFloat(product.price);
    const saleNum = parseFloat(product.sale_price);
    const discount = Math.round(((priceNum - saleNum) / priceNum) * 100);

    discountTag.textContent = `-${discount}%`;
    imageDiv.appendChild(discountTag);
  }

  const bodyDiv = document.createElement('div');
  bodyDiv.classList.add('product-body');

  const title = document.createElement('h2');
  title.classList.add('product-title');
  title.textContent = product.name;

  const desc = document.createElement('p');
  desc.classList.add('product-desc');
  desc.textContent = product.description;

  const meta = document.createElement('p');
  meta.classList.add('product-meta');
  meta.textContent = `${product.rating_average} (${product.rating_count}) In stock: ${product.stock_quantity}`;

  const footerDiv = document.createElement('div');
  footerDiv.classList.add('product-footer');

  const priceP = document.createElement('p');
  priceP.classList.add('price');

  if (product.sale_price !== null && product.sale_price !== undefined){
    const oldPriceSpan = document.createElement('span');
    oldPriceSpan.classList.add('old-price');
    oldPriceSpan.textContent = `$${product.price}`;

    const salePriceSpan = document.createElement('span');
    salePriceSpan.classList.add('sale');
    salePriceSpan.textContent = `$${product.sale_price}`;

    priceP.appendChild(oldPriceSpan);
    priceP.appendChild(document.createTextNode(' '));
    priceP.appendChild(salePriceSpan);
  } else{
    priceP.textContent = `$${product.price}`;
  }

  const addToCartBtn = document.createElement('button');
  addToCartBtn.type = 'button';
  addToCartBtn.classList.add('btn', 'btn-primary', 'btn-sm');
  addToCartBtn.textContent = 'Add to cart';

  footerDiv.appendChild(priceP);
  footerDiv.appendChild(addToCartBtn);

  bodyDiv.appendChild(title);
  bodyDiv.appendChild(desc);
  bodyDiv.appendChild(meta);
  bodyDiv.appendChild(footerDiv);

  article.appendChild(imageDiv);
  article.appendChild(bodyDiv);

  return article;
}

async function loadProducts(page){
  let response;
  try{
    response = await fetch('/api/products?page=' + page + '&limit=10', {
      headers: { 'Authorization': 'Bearer ' + getToken() }
    });
  } catch(error){
    statusElement.textContent = 'Server is unavailable';
    return;
  }

  if (response.status === 401){
    logout();
    return;
  }

  if (response.ok === false){
    productsContainer.textContent = 'Failed to load products. Please try again';
    statusElement.textContent = '';
    return;
  }

  const data = await response.json();
  statusElement.textContent = '';
  productsContainer.textContent = '';

  for (const product of data.data){
    const card = createProductCard(product);
    productsContainer.appendChild(card);
  }

  currentPage = data.pagination.page;
  pageInfo.textContent = 'Page ' + data.pagination.page + ' of ' + data.pagination.totalPages;
  prevBtn.disabled = !data.pagination.hasPrev;
  nextBtn.disabled = !data.pagination.hasNext;
}

async function handleLogin(event){
  event.preventDefault();
  loginError.textContent = '';
  const credentials = {login: loginInput.value, password: passwordInput.value};

  let response;
  try{
    response = await fetch('/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials)
    });
  } catch(error){
    loginError.textContent = 'Server is unavailable';
    return;
  }

  if (response.status === 401){
    loginError.textContent = 'Wrong login or password';
    return;
  }

  if (response.ok === false){
    loginError.textContent = 'Login failed, please try again';
    return;
  }

  const data = await response.json();
  saveToken(data.token);
  startApp();
}

function startApp(){
  const token = getToken();

  if (token === null){
    showLoginForm();
    return;
  }

  const payload = decodeTokenPayload(token);
  if (payload === null){
    logout();
    return;
  }

  showShop(payload.login);
  loadProducts(1);
}

function showPrevPage(){
  if (currentPage > 1) {
    loadProducts(currentPage - 1);
  }
}

function showNextPage(){
  loadProducts(currentPage + 1);
}

loginForm.addEventListener('submit', handleLogin);
logoutBtn.addEventListener('click', logout);
prevBtn.addEventListener('click', showPrevPage);
nextBtn.addEventListener('click', showNextPage);

startApp();






