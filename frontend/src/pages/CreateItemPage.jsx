import CreateItemForm from '../components/items/CreateItemForm';

const CreateItemPage = () => {
  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div className="text-center sm:text-left">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Create New Auction</h1>
        <p className="text-lg text-gray-600">List your item for auction and start receiving bids</p>
      </div>
      <div className="card">
        <div className="card-body">
          <CreateItemForm />
        </div>
      </div>
    </div>
  );
};

export default CreateItemPage;