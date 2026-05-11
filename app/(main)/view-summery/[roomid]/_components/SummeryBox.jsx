import React from 'react';
import ReactMarkdown from 'react-markdown';

function summeryBox ({summery}){
    return(
        <div className='h-[60vh] overflow-auto'>
            
      <ReactMarkdown className='text-base/8'>{summery}</ReactMarkdown>
        </div>
    )
}

export default summeryBox