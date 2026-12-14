const productsContainer = document.getElementById('products');
const statusElement = document.getElementById('status');
const pagination = document.getElementById('pagination');

const prevBtn = pagination.querySelector('button:first-child');
const nextBtn = pagination.querySelector('button:last-child');
const pageInfo = pagination.querySelector('.page-info');

let currentPage = 1;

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
  try{
    statusElement.textContent = 'Loading';
    const response = await fetch(`https://http-api-1.zavhorodnii.org/api/products?page=${page}&limit=10`);

    if (!response.ok){
      throw new Error(`Error! status: ${response.status}`);
    }

    const data = await response.json();
    statusElement.textContent = '';

    const products = data.data;
    const pagination = data.pagination;
  
    productsContainer.textContent = '';

    products.forEach(product => {
      const card = createProductCard(product);
      productsContainer.appendChild(card);
    });

    currentPage = pagination.page;
    pageInfo.textContent = `Page ${pagination.page} of ${pagination.totalPages}`;

    prevBtn.disabled = !pagination.hasPrev;
    nextBtn.disabled = !pagination.hasNext;
  } catch (error){
    console.error('Error fetching products: ', error);
    productsContainer.textContent = 'Failed to load products. Please try again';
    statusElement.textContent = '';
  }
}

prevBtn.addEventListener('click', () => {
  if (currentPage > 1){
    loadProducts(currentPage - 1);
  }
});

nextBtn.addEventListener('click', () => {
  loadProducts(currentPage + 1);
});

loadProducts(1);






