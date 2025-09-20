import ItemList from '../components/items/ItemList';

const ItemsPage = () => {
  return (
    <div className="space-y-8">
      <div className="text-center sm:text-left">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Active Auctions</h1>
        <p className="text-lg text-gray-600">Browse all active auction items and place your bids</p>
      </div>
      <ItemList />
    </div>
  );
};

export default ItemsPage;